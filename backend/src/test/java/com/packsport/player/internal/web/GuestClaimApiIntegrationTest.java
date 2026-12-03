package com.packsport.player.internal.web;

import com.jayway.jsonpath.JsonPath;
import com.packsport.TestPlayers;
import com.packsport.TestcontainersConfiguration;
import com.packsport.account.internal.service.TokenService;
import com.packsport.player.PlayerDirectory;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;
import org.springframework.transaction.annotation.Transactional;

import java.io.UnsupportedEncodingException;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * End-to-end test of US-52: the creator of a match (or a team's captain) makes a link for a guest,
 * who takes back their profile by signing up through it, or by merging it into the account they
 * already have. Their matches, stats and ratings follow without a copy. Each test is rolled back.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Transactional
class GuestClaimApiIntegrationTest {

    private static final String FULL_RATING = """
            {"scores": {"SPEED": 7.5, "TECHNIQUE": 8, "PASSING": 6, "SHOOTING": 5,
                        "DEFENDING": 9, "TEAMWORK": 8, "FAIR_PLAY": 10}}
            """;

    @Autowired
    private MockMvcTester mvc;

    @Autowired
    private PlayerDirectory directory;

    @Autowired
    private TokenService tokens;

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private EntityManager entityManager;

    private TestPlayers testPlayers;
    private List<String> sideA;
    private List<String> sideB;
    private String matchId;
    private String guest;

    /** A played match: side B is four players and the guest "Karim", whom side A rated. */
    @BeforeEach
    void playAMatchWithAGuest() throws Exception {
        testPlayers = new TestPlayers(directory, tokens);
        sideA = testPlayers.create(5);
        sideB = testPlayers.create(4);
        MvcTestResult created = mvc.post().uri("/api/matches")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(creator()))
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {
                          "sportCode": "FOOTBALL",
                          "playedAt": "2026-11-26T19:00:00Z",
                          "sideA": {"playerIds": %s},
                          "sideB": {"playerIds": %s, "guestNames": ["Karim"]}
                        }
                        """.formatted(json(sideA), json(sideB)))
                .exchange();
        assertThat(created).hasStatus(HttpStatus.CREATED);
        matchId = JsonPath.read(created.getResponse().getContentAsString(), "$.id");
        List<String> sideBIds = JsonPath.read(created.getResponse().getContentAsString(), "$.sideB.playerIds");
        guest = sideBIds.stream().filter(id -> !sideB.contains(id)).findFirst().orElseThrow();
        assertThat(mvc.put().uri("/api/matches/" + matchId + "/score")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(creator()))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"periods\": [{\"sideA\": 4, \"sideB\": 2}]}")
                .exchange()).hasStatusOk();
        assertThat(mvc.put().uri("/api/matches/" + matchId + "/ratings/" + guest)
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(sideA.get(1)))
                .contentType(MediaType.APPLICATION_JSON)
                .content(FULL_RATING)
                .exchange()).hasStatusOk();
    }

    @Test
    void aGuestSignsUpThroughTheLinkAndKeepsTheirMatches() throws Exception {
        // Only the match's creator makes the link, and only for one of its guests.
        assertThat(matchLink(sideA.get(1), guest)).hasStatus(HttpStatus.FORBIDDEN);
        assertThat(matchLink(creator(), sideB.get(0))).hasStatus(HttpStatus.BAD_REQUEST);

        MvcTestResult made = matchLink(creator(), guest);
        assertThat(made).hasStatusOk();
        String token = JsonPath.read(made.getResponse().getContentAsString(), "$.token");
        Instant expiresAt = Instant.parse(JsonPath.read(made.getResponse().getContentAsString(), "$.expiresAt"));
        assertThat(token).hasSize(43);
        assertThat(expiresAt).isBetween(Instant.now().plus(Duration.ofDays(7)).minusSeconds(60),
                Instant.now().plus(Duration.ofDays(7)).plusSeconds(60));

        // Anyone opening the link sees whose profile it is, and who sent it.
        MvcTestResult preview = mvc.get().uri("/api/public/guest-claims/" + token).exchange();
        assertThat(preview).hasStatusOk();
        assertThat(preview).bodyJson().extractingPath("$.guestName").isEqualTo("Karim");
        assertThat(preview).bodyJson().extractingPath("$.invitedByName").isEqualTo("Player 1");

        MvcTestResult registered = register("karim@example.com", token);
        assertThat(registered).hasStatus(HttpStatus.CREATED);
        // The same player: the guest's row became the account's, nothing was copied.
        assertThat(registered).bodyJson().extractingPath("$.player.id").isEqualTo(guest);
        assertThat(registered).bodyJson().extractingPath("$.player.handle").asString().startsWith("Karim B#");
        assertThat(directory.isGuest(UUID.fromString(guest))).isFalse();
        assertThat(count("SELECT count(*) FROM player_rating WHERE rated_id = ?::uuid", guest)).isEqualTo(1);

        // The link works once.
        assertThat(mvc.get().uri("/api/public/guest-claims/" + token).exchange()).hasStatus(HttpStatus.NOT_FOUND);
        assertThat(register("other@example.com", token)).hasStatus(HttpStatus.BAD_REQUEST);
    }

    @Test
    void aRegisteredPlayerMergesTheGuestIntoTheirAccount() {
        String karim = testPlayers.create("Karim");
        String token = token(matchLink(creator(), guest));

        assertThat(merge(karim, token)).hasStatus(HttpStatus.NO_CONTENT);

        // The match, the stats line and the rating received now belong to the account.
        assertThat(count("SELECT count(*) FROM match_player WHERE player_id = ?::uuid", karim)).isEqualTo(1);
        assertThat(count("SELECT count(*) FROM player_rating WHERE rated_id = ?::uuid", karim)).isEqualTo(1);
        assertThat(count("SELECT count(*) FROM player_rating_score s JOIN player_rating r ON r.id = s.rating_id"
                + " WHERE r.rated_id = ?::uuid", karim)).isEqualTo(7);
        assertThat(count("SELECT count(*) FROM match_player WHERE player_id = ?::uuid", guest)).isZero();
        assertThat(directory.findProfile(UUID.fromString(guest))).isEmpty();
        assertThat(mvc.get().uri("/api/public/guest-claims/" + token).exchange()).hasStatus(HttpStatus.NOT_FOUND);
        assertThat(merge(karim, token)).hasStatus(HttpStatus.NOT_FOUND);
    }

    @Test
    void aMergeIsRefusedWhenBothPlayedTheSameMatch() {
        String token = token(matchLink(creator(), guest));

        MvcTestResult refused = merge(sideB.get(0), token);

        assertThat(refused).hasStatus(HttpStatus.CONFLICT);
        assertThat(refused).bodyJson().extractingPath("$.sharedMatches.length()").isEqualTo(1);
        // Nothing moved.
        assertThat(count("SELECT count(*) FROM match_player WHERE player_id = ?::uuid", guest)).isEqualTo(1);
        assertThat(directory.isGuest(UUID.fromString(guest))).isTrue();
    }

    @Test
    void aTeamCaptainMakesTheLinkAndTheMergeKeepsOnePlaceInTheTeam() throws Exception {
        String captain = creator();
        MvcTestResult team = mvc.post().uri("/api/teams")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(captain))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"sportCode\": \"FOOTBALL\", \"name\": \"FC Boulot\"}")
                .exchange();
        String teamId = JsonPath.read(team.getResponse().getContentAsString(), "$.id");
        MvcTestResult added = mvc.post().uri("/api/teams/" + teamId + "/guests")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(captain))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\": \"Tonton\"}")
                .exchange();
        String tonton = JsonPath.read(added.getResponse().getContentAsString(), "$.members[1].playerId");
        // Tonton's account is in the team already, as a member.
        String account = testPlayers.create("Tonton");
        entityManager.flush();
        jdbc.update("INSERT INTO team_member (team_id, player_id, role, joined_at) VALUES (?::uuid, ?::uuid, 'MEMBER', now())",
                teamId, account);

        assertThat(teamLink(sideA.get(1), teamId, tonton)).hasStatus(HttpStatus.FORBIDDEN);
        assertThat(teamLink(captain, teamId, account)).hasStatus(HttpStatus.BAD_REQUEST);
        String token = token(teamLink(captain, teamId, tonton));

        assertThat(merge(account, token)).hasStatus(HttpStatus.NO_CONTENT);

        assertThat(count("SELECT count(*) FROM team_member WHERE team_id = ?::uuid", teamId)).isEqualTo(2);
        assertThat(count("SELECT count(*) FROM team_member WHERE player_id = ?::uuid", tonton)).isZero();
    }

    @Test
    void aLinkStopsWorkingAfterSevenDaysOrOnceReplaced() {
        String old = token(matchLink(creator(), guest));
        String fresh = token(matchLink(creator(), guest));

        assertThat(mvc.get().uri("/api/public/guest-claims/" + old).exchange()).hasStatus(HttpStatus.NOT_FOUND);
        assertThat(mvc.get().uri("/api/public/guest-claims/" + fresh).exchange()).hasStatusOk();

        entityManager.flush();
        jdbc.update("UPDATE guest_claim SET expires_at = now() - interval '1 minute' WHERE guest_id = ?::uuid", guest);
        // The link loaded before would still say it works.
        entityManager.clear();

        assertThat(mvc.get().uri("/api/public/guest-claims/" + fresh).exchange()).hasStatus(HttpStatus.NOT_FOUND);
        assertThat(register("late@example.com", fresh)).hasStatus(HttpStatus.BAD_REQUEST);
    }

    private String creator() {
        return sideA.get(0);
    }

    private MvcTestResult matchLink(String by, String guestId) {
        return mvc.post().uri("/api/matches/" + matchId + "/guests/" + guestId + "/claim-link")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(by)).exchange();
    }

    private MvcTestResult teamLink(String by, String teamId, String guestId) {
        return mvc.post().uri("/api/teams/" + teamId + "/guests/" + guestId + "/claim-link")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(by)).exchange();
    }

    private MvcTestResult register(String email, String claimToken) {
        return mvc.post().uri("/api/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"email": "%s", "password": "a-long-password-1", "nickname": "Karim B",
                         "claimToken": "%s"}
                        """.formatted(email, claimToken))
                .exchange();
    }

    private MvcTestResult merge(String playerId, String token) {
        return mvc.post().uri("/api/me/guest-claims/" + token)
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(playerId)).exchange();
    }

    /** Reads the database, past what JPA has not written yet. */
    private int count(String sql, String id) {
        entityManager.flush();
        Integer count = jdbc.queryForObject(sql, Integer.class, id);
        return count == null ? 0 : count;
    }

    private static String token(MvcTestResult result) {
        assertThat(result).hasStatusOk();
        try {
            return JsonPath.read(result.getResponse().getContentAsString(), "$.token");
        } catch (UnsupportedEncodingException e) {
            throw new IllegalStateException(e);
        }
    }

    private static String json(List<String> ids) {
        return ids.stream().map(id -> "\"" + id + "\"").collect(Collectors.joining(", ", "[", "]"));
    }
}
