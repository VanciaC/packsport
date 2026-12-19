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

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Validating and deleting a leisure match end to end (US-16, #35): the creator validates the
 * score and the stats, or the match validates itself 72 h after its creation; nothing changes
 * after. The creator deletes a match with its players, stats and ratings. Each test is rolled back.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Transactional
class MatchValidationApiIntegrationTest {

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
    private String creator;
    private List<String> sideA;
    private List<String> sideB;
    private String matchId;

    @BeforeEach
    void createMatch() throws Exception {
        testPlayers = new TestPlayers(directory, tokens);
        testFriends = new TestFriends(jdbc);
        creator = testPlayers.create("Organiser");
        sideA = new ArrayList<>(testPlayers.create(4));
        sideA.add(creator);
        sideB = testPlayers.create(5);
        testFriends.befriend(creator, sideA, sideB);
        MvcTestResult created = mvc.post().uri("/api/matches")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(creator))
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"sportCode": "FOOTBALL", "playedAt": "2026-11-26T19:00:00Z",
                         "sideA": {"playerIds": %s}, "sideB": {"playerIds": %s}}
                        """.formatted(json(sideA), json(sideB)))
                .exchange();
        assertThat(created).hasStatus(HttpStatus.CREATED);
        matchId = JsonPath.read(created.getResponse().getContentAsString(), "$.id");
    }

    @Test
    void theCreatorValidatesAndTheScoreCantChangeAfter() {
        putScore("[{\"sideA\": 2, \"sideB\": 1}]");
        putStats(sideA.get(0), "{\"GOALS\": 2}");

        MvcTestResult validated = validate(creator);

        assertThat(validated).hasStatusOk();
        assertThat(validated).bodyJson().extractingPath("$.validatedAt").isNotNull();
        MvcTestResult score = putScore("[{\"sideA\": 3, \"sideB\": 1}]");
        assertThat(score).hasStatus(HttpStatus.CONFLICT);
        assertThat(score).bodyJson().extractingPath("$.detail")
                .isEqualTo("The match is validated: its score can't change any more");
        // #373: the stats stay open during the rating window.
        assertThat(putStats(sideA.get(0), "{\"GOALS\": 1}")).hasStatusOk();
        assertThat(validate(creator)).hasStatus(HttpStatus.CONFLICT);
    }

    @Test
    void onlyTheCreatorValidatesAMatchWithAScore() {
        assertThat(validate(creator)).hasStatus(HttpStatus.BAD_REQUEST)
                .bodyJson().extractingPath("$.detail").isEqualTo("Enter the score before validating the match");
        putScore("[{\"sideA\": 2, \"sideB\": 1}]");

        assertThat(validate(sideB.get(0))).hasStatus(HttpStatus.BAD_REQUEST)
                .bodyJson().extractingPath("$.detail").isEqualTo("Only the creator of the match can validate it");
    }

    @Test
    void aMatchValidatesItself72HoursAfterItsCreation() {
        putScore("[{\"sideA\": 2, \"sideB\": 1}]");
        assertThat(get()).bodyJson().extractingPath("$.validatedAt").isNull();

        // As if the match had been created 73 hours ago. The test's transaction holds the match
        // in Hibernate's memory: write it first, then forget it so the next request reads the row.
        entityManager.flush();
        jdbc.update("update match set created_at = now() - interval '73 hours' where id = ?", UUID.fromString(matchId));
        entityManager.clear();

        assertThat(get()).bodyJson().extractingPath("$.validatedAt").isNotNull();
        assertThat(putScore("[{\"sideA\": 3, \"sideB\": 1}]")).hasStatus(HttpStatus.CONFLICT);
    }

    @Test
    void theCreatorDeletesTheMatchWithItsStatsAndRatings() {
        putScore("[{\"sideA\": 2, \"sideB\": 1}]");
        putStats(sideA.get(0), "{\"GOALS\": 2}");
        validate(creator);
        // A teammate rates the creator: the rating goes with the match.
        MvcTestResult rated = mvc.put().uri("/api/matches/" + matchId + "/ratings/" + creator)
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(sideA.get(0)))
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"scores": {"SPEED": 7, "TECHNIQUE": 7, "PASSING": 7, "SHOOTING": 7,
                                    "DEFENDING": 7, "TEAMWORK": 7, "FAIR_PLAY": 7}}
                        """)
                .exchange();
        assertThat(rated.getResponse().getStatus()).isLessThan(300);
        // In the app each request commits; here everything shares the test's transaction, so the
        // rating is written now, before the match is deleted, as it would be.
        entityManager.flush();
        assertThat(count("player_rating", UUID.fromString(matchId))).isEqualTo(1);

        MvcTestResult deleted = mvc.delete().uri("/api/matches/" + matchId)
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(creator)).exchange();

        assertThat(deleted).hasStatus(HttpStatus.NO_CONTENT);
        assertThat(get()).hasStatus(HttpStatus.NOT_FOUND);
        UUID id = UUID.fromString(matchId);
        assertThat(count("match_player", id)).isZero();
        assertThat(count("match_player_stat", id)).isZero();
        assertThat(count("player_rating", id)).isZero();
    }

    @Test
    void onlyTheCreatorDeletesTheMatch() {
        MvcTestResult refused = mvc.delete().uri("/api/matches/" + matchId)
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(sideB.get(0))).exchange();

        assertThat(refused).hasStatus(HttpStatus.FORBIDDEN);
        assertThat(get()).hasStatusOk();
        assertThat(mvc.delete().uri("/api/matches/" + UUID.randomUUID())
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(creator)).exchange())
                .hasStatus(HttpStatus.NOT_FOUND);
    }

    @Test
    void myMatchesSaysWhoCreatedItAndWhenItValidates() {
        MvcTestResult mine = mvc.get().uri("/api/me/matches")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(creator)).exchange();

        assertThat(mine).bodyJson().extractingPath("$[0].createdByMe").isEqualTo(true);
        assertThat(mine).bodyJson().extractingPath("$[0].validatedAt").isNull();
        assertThat(mine).bodyJson().extractingPath("$[0].validatesAt").isNotNull();
    }

    private int count(String table, UUID match) {
        Integer rows = jdbc.queryForObject("select count(*) from " + table + " where match_id = ?", Integer.class, match);
        return rows == null ? 0 : rows;
    }

    private MvcTestResult get() {
        return mvc.get().uri("/api/matches/" + matchId)
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(creator)).exchange();
    }

    private MvcTestResult validate(String by) {
        return mvc.post().uri("/api/matches/" + matchId + "/validation")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(by)).exchange();
    }

    private MvcTestResult putScore(String periods) {
        return mvc.put().uri("/api/matches/" + matchId + "/score")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(creator))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"periods\": " + periods + "}")
                .exchange();
    }

    private MvcTestResult putStats(String playerId, String stats) {
        return mvc.put().uri("/api/matches/" + matchId + "/players/" + playerId + "/stats")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(creator))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"stats\": " + stats + "}")
                .exchange();
    }

    private static String json(List<String> ids) {
        return ids.stream().map(id -> "\"" + id + "\"").collect(Collectors.joining(", ", "[", "]"));
    }
}
