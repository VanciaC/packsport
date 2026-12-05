package com.packsport.account.internal.web;

import com.jayway.jsonpath.JsonPath;
import com.packsport.TestFriends;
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
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * End-to-end test of US-06: Karim downloads his data, then deletes his account. What is his goes
 * (identity, card, friends, places in teams and upcoming matches); what the others need stays
 * (his place and stats in the played match, the ratings he gave, made anonymous), so their cards
 * do not change. Each test is rolled back.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Transactional
class AccountDeletionApiIntegrationTest {

    private static final String PASSWORD = "a-long-password-1";
    private static final String FULL_RATING = """
            {"scores": {"SPEED": 7.5, "TECHNIQUE": 8, "PASSING": 6, "SHOOTING": 5,
                        "DEFENDING": 9, "TEAMWORK": 8, "FAIR_PLAY": 10}%s}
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
    private TestFriends testFriends;
    private List<String> sideA;
    private List<String> sideB;
    private String karim;
    private String karimToken;
    private String playedMatch;

    /**
     * Karim, with a real account, played a match on side B: he scored, side A's second player rated
     * him, and he rated side A's first player with his name. He has a friend.
     */
    @BeforeEach
    void karimPlayedAMatch() throws Exception {
        testPlayers = new TestPlayers(directory, tokens);
        testFriends = new TestFriends(jdbc);
        MvcTestResult registered = mvc.post().uri("/api/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"email": "karim@example.com", "password": "%s", "nickname": "Karim"}
                        """.formatted(PASSWORD))
                .exchange();
        assertThat(registered).hasStatus(HttpStatus.CREATED);
        karim = JsonPath.read(registered.getResponse().getContentAsString(), "$.player.id");
        karimToken = "Bearer " + JsonPath.read(registered.getResponse().getContentAsString(), "$.accessToken");
        sideA = testPlayers.create(5);
        sideB = testPlayers.create(4);

        playedMatch = createMatch(sideA.get(0), "2026-11-26T19:00:00Z", sideA, withKarim(sideB));
        assertThat(mvc.put().uri("/api/matches/" + playedMatch + "/score")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(sideA.get(0)))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"periods\": [{\"sideA\": 4, \"sideB\": 2}]}")
                .exchange()).hasStatusOk();
        assertThat(mvc.put().uri("/api/matches/" + playedMatch + "/players/" + karim + "/stats")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(sideA.get(0)))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"stats\": {\"GOALS\": 2}}")
                .exchange()).hasStatusOk();
        // #269: rating opens once the creator validates the match.
        assertThat(mvc.post().uri("/api/matches/" + playedMatch + "/validation")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(sideA.get(0))).exchange()).hasStatusOk();
        assertThat(rate(testPlayers.bearer(sideA.get(1)), karim, "")).hasStatusOk();
        assertThat(rate(karimToken, sideA.get(0), ", \"signed\": true")).hasStatusOk();
        assertThat(mvc.put().uri("/api/me/friends/" + sideB.get(0))
                .header(HttpHeaders.AUTHORIZATION, karimToken).exchange()).hasStatusOk();
    }

    @Test
    void karimDownloadsEverythingTheAppKeepsAboutHim() {
        MvcTestResult export = mvc.get().uri("/api/me/data-export")
                .header(HttpHeaders.AUTHORIZATION, karimToken).exchange();

        assertThat(export).hasStatusOk();
        assertThat(export).headers().hasValue(HttpHeaders.CONTENT_DISPOSITION,
                "attachment; filename=\"packsport-data.json\"");
        assertThat(export).bodyJson().extractingPath("$.account.email").isEqualTo("karim@example.com");
        assertThat(export).bodyJson().extractingPath("$.profile.nickname").isEqualTo("Karim");
        assertThat(export).bodyJson().extractingPath("$.matches.matches.length()").isEqualTo(1);
        assertThat(export).bodyJson().extractingPath("$.matches.matches[0].myStats.GOALS").isEqualTo(2);
        assertThat(export).bodyJson().extractingPath("$.ratings.ratingsGiven.length()").isEqualTo(1);
        assertThat(export).bodyJson().extractingPath("$.ratings.ratingsGiven[0].signed").isEqualTo(true);
        // The match creator befriended him to register him (#269); his own request is there too.
        assertThat(export).bodyJson().extractingPath("$.friends[*].status").asArray().contains("REQUEST_SENT");
        // Never the password, never a rating received one by one.
        assertThat(export).bodyJson().doesNotHavePath("$.account.passwordHash");
        assertThat(export).bodyJson().doesNotHavePath("$.ratings.ratingsReceived");
    }

    @Test
    void aWrongPasswordDeletesNothing() {
        assertThat(delete(karimToken, "not-my-password")).hasStatus(HttpStatus.FORBIDDEN);

        assertThat(directory.isDeleted(UUID.fromString(karim))).isFalse();
        assertThat(count("SELECT count(*) FROM account WHERE player_id = ?::uuid", karim)).isEqualTo(1);
    }

    @Test
    void karimDeletesHisAccountAndTheOthersKeepTheirMatch() throws Exception {
        String upcomingOfKarim = createMatch(karim, inThreeDays(), sideA, withKarim(sideB), karimToken);
        String upcomingOfOthers = createMatch(sideA.get(0), inThreeDays(), sideA, withKarim(sideB));

        assertThat(delete(karimToken, PASSWORD)).hasStatus(HttpStatus.NO_CONTENT);
        entityManager.flush();

        // His identity is gone; his row stays, nameless, for the matches of the others.
        assertThat(jdbc.queryForObject("SELECT full_name FROM player WHERE id = ?::uuid", String.class, karim))
                .isEqualTo("Joueur supprimé");
        assertThat(jdbc.queryForObject("SELECT nickname FROM player WHERE id = ?::uuid", String.class, karim))
                .isNull();
        assertThat(directory.isDeleted(UUID.fromString(karim))).isTrue();
        assertThat(count("SELECT count(*) FROM account WHERE player_id = ?::uuid", karim)).isZero();
        assertThat(login(PASSWORD)).hasStatus(HttpStatus.UNAUTHORIZED);
        // His access token, still within its 15 minutes, no longer acts for him.
        assertThat(mvc.get().uri("/api/me/friends").header(HttpHeaders.AUTHORIZATION, karimToken).exchange())
                .hasStatus(HttpStatus.UNAUTHORIZED);

        // The played match keeps him and his goals; the rating he gave stays, without his name.
        assertThat(count("SELECT count(*) FROM match_player WHERE player_id = ?::uuid", karim)).isEqualTo(1);
        assertThat(count("SELECT count(*) FROM match_player_stat WHERE player_id = ?::uuid", karim)).isEqualTo(1);
        assertThat(count("SELECT count(*) FROM player_rating WHERE rater_id = ?::uuid AND NOT signed", karim))
                .isEqualTo(1);
        // His card is gone, and no one rates him any more.
        assertThat(count("SELECT count(*) FROM player_rating WHERE rated_id = ?::uuid", karim)).isZero();
        assertThat(rate(testPlayers.bearer(sideA.get(2)), karim, "")).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(count("SELECT count(*) FROM friendship WHERE requester_id = ?::uuid", karim)).isZero();

        // What was still to come: his own match is cancelled, he leaves the other one.
        assertThat(count("SELECT count(*) FROM match WHERE id = ?::uuid", upcomingOfKarim)).isZero();
        assertThat(count("SELECT count(*) FROM match_player WHERE match_id = ?::uuid", upcomingOfOthers))
                .isEqualTo(9);
    }

    @Test
    void anotherMemberLeadsHisTeamAndATeamOfGuestsGoes() throws Exception {
        String bleus = createTeam("Les Bleus");
        entityManager.flush();
        jdbc.update("INSERT INTO team_member (team_id, player_id, role, joined_at) VALUES (?::uuid, ?::uuid,"
                + " 'MEMBER', now())", bleus, sideB.get(1));
        String cousins = createTeam("Les Cousins");
        assertThat(mvc.post().uri("/api/teams/" + cousins + "/guests")
                .header(HttpHeaders.AUTHORIZATION, karimToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\": \"Tonton\"}")
                .exchange()).hasStatusOk();

        assertThat(delete(karimToken, PASSWORD)).hasStatus(HttpStatus.NO_CONTENT);

        assertThat(jdbc.queryForObject("SELECT role FROM team_member WHERE team_id = ?::uuid AND player_id = ?::uuid",
                String.class, bleus, sideB.get(1))).isEqualTo("CAPTAIN");
        assertThat(count("SELECT count(*) FROM team WHERE id = ?::uuid", cousins)).isZero();
    }

    private List<String> withKarim(List<String> side) {
        return java.util.stream.Stream.concat(side.stream(), java.util.stream.Stream.of(karim)).toList();
    }

    private String createMatch(String creator, String playedAt, List<String> a, List<String> b) throws Exception {
        return createMatch(creator, playedAt, a, b, testPlayers.bearer(creator));
    }

    private String createMatch(String creator, String playedAt, List<String> a, List<String> b, String bearer)
            throws Exception {
        testFriends.befriend(creator, a, b);
        MvcTestResult created = mvc.post().uri("/api/matches")
                .header(HttpHeaders.AUTHORIZATION, bearer)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"sportCode": "FOOTBALL", "playedAt": "%s",
                         "sideA": {"playerIds": %s}, "sideB": {"playerIds": %s}}
                        """.formatted(playedAt, json(a), json(b)))
                .exchange();
        assertThat(created).hasStatus(HttpStatus.CREATED);
        return JsonPath.read(created.getResponse().getContentAsString(), "$.id");
    }

    private String createTeam(String name) throws UnsupportedEncodingException {
        MvcTestResult team = mvc.post().uri("/api/teams")
                .header(HttpHeaders.AUTHORIZATION, karimToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"sportCode\": \"FOOTBALL\", \"name\": \"%s\"}".formatted(name))
                .exchange();
        assertThat(team).hasStatus(HttpStatus.CREATED);
        return JsonPath.read(team.getResponse().getContentAsString(), "$.id");
    }

    private MvcTestResult rate(String bearer, String ratedId, String extra) {
        return mvc.put().uri("/api/matches/" + playedMatch + "/ratings/" + ratedId)
                .header(HttpHeaders.AUTHORIZATION, bearer)
                .contentType(MediaType.APPLICATION_JSON)
                .content(FULL_RATING.formatted(extra))
                .exchange();
    }

    private MvcTestResult delete(String bearer, String password) {
        return mvc.post().uri("/api/me/deletion")
                .header(HttpHeaders.AUTHORIZATION, bearer)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"password\": \"%s\"}".formatted(password))
                .exchange();
    }

    private MvcTestResult login(String password) {
        return mvc.post().uri("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\": \"karim@example.com\", \"password\": \"%s\"}".formatted(password))
                .exchange();
    }

    /** Reads the database, past what JPA has not written yet. */
    private int count(String sql, String id) {
        entityManager.flush();
        Integer count = jdbc.queryForObject(sql, Integer.class, id);
        return count == null ? 0 : count;
    }

    private static String inThreeDays() {
        return Instant.now().plus(3, ChronoUnit.DAYS).truncatedTo(ChronoUnit.MINUTES).toString();
    }

    private static String json(List<String> ids) {
        return ids.stream().map(id -> "\"" + id + "\"").collect(Collectors.joining(", ", "[", "]"));
    }
}
