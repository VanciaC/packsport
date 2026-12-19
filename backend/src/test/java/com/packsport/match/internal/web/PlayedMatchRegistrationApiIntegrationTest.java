package com.packsport.match.internal.web;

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

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * End-to-end test of #269: who is put in a match recorded after it was played. The creator's
 * friends are registered and may withdraw until the match is validated; any other player is asked
 * "As-tu joué ce match ?" and joins only if they accept, within two days. The lineup is final at
 * the validation, which waits for the answers.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Transactional
class PlayedMatchRegistrationApiIntegrationTest {

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private EntityManager entityManager;

    @Autowired
    private MockMvcTester mvc;

    @Autowired
    private PlayerDirectory directory;

    @Autowired
    private TokenService tokens;

    private TestPlayers testPlayers;
    private List<String> sideA;
    private List<String> sideB;
    private String creator;
    private String stranger;

    /** Side A: the creator and four friends. Side B: four friends and a player who is not one. */
    @BeforeEach
    void createPlayers() {
        testPlayers = new TestPlayers(directory, tokens);
        sideA = testPlayers.create(5);
        creator = sideA.getFirst();
        sideB = new ArrayList<>(testPlayers.create(4));
        new TestFriends(jdbc).befriend(creator, sideA, sideB);
        stranger = testPlayers.create("Inconnu");
        sideB.add(stranger);
    }

    @Test
    void aPlayerWhoIsNotAFriendIsAskedIfTheyPlayedAndJoinsOnceTheyAccept() {
        MvcTestResult created = createPlayedMatch();
        String match = id(created);

        // Friends are in at once; the stranger is not, until they answer.
        assertThat(created).bodyJson().extractingPath("$.sideA.playerIds").asArray().hasSize(5);
        assertThat(created).bodyJson().extractingPath("$.sideB.playerIds").asArray()
                .hasSize(4).doesNotContain(stranger);
        MvcTestResult received = get(stranger, "/api/me/match-invitations");
        assertThat(received).bodyJson().extractingPath("$[0].matchId").isEqualTo(match);
        assertThat(received).bodyJson().extractingPath("$[0].played").isEqualTo(true);
        assertThat(received).bodyJson().extractingPath("$[0].side").isEqualTo("B");

        // The pending answer counts towards side B's five, so the score can be entered...
        assertThat(score(match)).hasStatusOk();
        // ...but the lineup is final at the validation: it waits for the answer.
        assertThat(validate(match)).hasStatus(HttpStatus.BAD_REQUEST)
                .bodyJson().extractingPath("$.detail").asString().contains("Wait for the invited players");

        assertThat(mvc.put().uri("/api/me/match-invitations/" + match)
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(stranger)).exchange()).hasStatusOk();
        assertThat(get(creator, "/api/matches/" + match)).bodyJson()
                .extractingPath("$.sideB.playerIds").asArray().contains(stranger);
        assertThat(validate(match)).hasStatusOk();
    }

    @Test
    void aFriendPutInTheMatchIsToldUntilTheyOpenIt() {
        String match = id(createPlayedMatch());
        String friend = sideA.get(1);

        assertThat(get(friend, "/api/me/matches")).bodyJson().extractingPath("$[0].addedToSee").isEqualTo(true);
        assertThat(get(creator, "/api/me/matches")).as("the creator put them in")
                .bodyJson().extractingPath("$[0].addedToSee").isEqualTo(false);

        assertThat(mvc.post().uri("/api/matches/" + match + "/added/seen")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(friend)).exchange()).hasStatusOk();

        assertThat(get(friend, "/api/me/matches")).bodyJson().extractingPath("$[0].addedToSee").isEqualTo(false);
        assertThat(get(sideB.getFirst(), "/api/me/matches")).as("the others still see it")
                .bodyJson().extractingPath("$[0].addedToSee").isEqualTo(true);
        // The stranger joins by answering: nobody put them in.
        assertThat(mvc.put().uri("/api/me/match-invitations/" + match)
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(stranger)).exchange()).hasStatusOk();
        assertThat(get(stranger, "/api/me/matches")).bodyJson().extractingPath("$[0].addedToSee").isEqualTo(false);
    }

    @Test
    void anUnansweredQuestionExpiresAfterTwoDays() {
        String match = id(createPlayedMatch());
        assertThat(score(match)).hasStatusOk();
        // Write the score first: clear() below forgets what JPA has not written yet.
        entityManager.flush();
        jdbc.update("UPDATE match_invitation SET created_at = now() - INTERVAL '49 hours' WHERE match_id = ?",
                UUID.fromString(match));
        entityManager.clear();

        assertThat(get(stranger, "/api/me/match-invitations")).bodyJson().extractingPath("$").asArray().isEmpty();
        assertThat(mvc.put().uri("/api/me/match-invitations/" + match)
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(stranger)).exchange())
                .hasStatus(HttpStatus.CONFLICT);
        // Side B now misses a player: a guest completes it, then the match can be validated.
        assertThat(validate(match)).hasStatus(HttpStatus.BAD_REQUEST)
                .bodyJson().extractingPath("$.detail").asString().contains("needed to validate");
        assertThat(mvc.post().uri("/api/matches/" + match + "/sides/B/guests")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(creator))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\": \"Momo\"}")
                .exchange()).hasStatusOk();
        assertThat(validate(match)).hasStatusOk();
    }

    @Test
    void aFriendRegisteredWithdrawsUntilTheMatchIsValidated() {
        String match = id(createPlayedMatch());
        String friend = sideA.get(1);

        assertThat(withdraw(match, friend)).hasStatusOk()
                .bodyJson().extractingPath("$.sideA.playerIds").asArray().doesNotContain(friend);
        // The creator deletes the match instead.
        assertThat(withdraw(match, creator)).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(withdraw(match, testPlayers.create("Dehors"))).hasStatus(HttpStatus.BAD_REQUEST);

        // Once validated, nobody leaves.
        assertThat(mvc.put().uri("/api/me/match-invitations/" + match)
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(stranger)).exchange()).hasStatusOk();
        assertThat(mvc.post().uri("/api/matches/" + match + "/sides/A/guests")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(creator))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\": \"Momo\"}")
                .exchange()).hasStatusOk();
        assertThat(score(match)).hasStatusOk();
        assertThat(validate(match)).hasStatusOk();
        assertThat(withdraw(match, sideA.get(2))).hasStatus(HttpStatus.CONFLICT);
    }

    private MvcTestResult createPlayedMatch() {
        MvcTestResult created = mvc.post().uri("/api/matches")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(creator))
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"sportCode": "FOOTBALL", "playedAt": "%s",
                         "sideA": {"playerIds": %s}, "sideB": {"playerIds": %s}}
                        """.formatted(Instant.now().minus(1, ChronoUnit.DAYS), json(sideA), json(sideB)))
                .exchange();
        assertThat(created).hasStatus(HttpStatus.CREATED);
        return created;
    }

    private MvcTestResult score(String match) {
        return mvc.put().uri("/api/matches/" + match + "/score")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(creator))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"periods\": [{\"sideA\": 3, \"sideB\": 1}]}")
                .exchange();
    }

    private MvcTestResult validate(String match) {
        return mvc.post().uri("/api/matches/" + match + "/validation")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(creator)).exchange();
    }

    private MvcTestResult withdraw(String match, String player) {
        return mvc.post().uri("/api/matches/" + match + "/withdrawal")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(player)).exchange();
    }

    private MvcTestResult get(String player, String uri) {
        return mvc.get().uri(uri).header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(player)).exchange();
    }

    private static String id(MvcTestResult created) {
        try {
            return JsonPath.read(created.getResponse().getContentAsString(), "$.id");
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }

    private static String json(List<String> ids) {
        return ids.stream().map(id -> "\"" + id + "\"").collect(Collectors.joining(", ", "[", "]"));
    }
}
