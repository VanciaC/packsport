package com.packsport.match.internal.web;

import com.packsport.TestCenters;
import com.packsport.TestFriends;
import com.packsport.TestPlayers;
import com.packsport.TestcontainersConfiguration;
import com.packsport.account.internal.service.TokenService;
import com.packsport.player.PlayerDirectory;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * End-to-end test of the match API: full context, real Postgres, players created
 * through the player API. Each test is rolled back.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Transactional
class MatchApiIntegrationTest {

    @Autowired
    private MockMvcTester mvc;

    @Autowired
    private PlayerDirectory directory;

    @Autowired
    private TokenService tokens;

    @Autowired
    private JdbcTemplate jdbc;

    private TestPlayers testPlayers;
    private TestFriends testFriends;

    /** The logged-in player creating the matches of each test: manages every side without a referent. */
    private String creator;

    @BeforeEach
    void createCreator() {
        // Runs inside the test's transaction: rolled back with it.
        testPlayers = new TestPlayers(directory, tokens);
        testFriends = new TestFriends(jdbc);
        creator = testPlayers.create("Organiser");
    }

    @Test
    void createsPickupMatchWithTheSportDefaults() {
        List<String> sideA = createPlayers(5);
        List<String> sideB = createPlayers(5);

        MvcTestResult created = createMatch("""
                {
                  "sportCode": "FOOTBALL",
                  "playedAt": "2026-11-26T19:00:00Z",
                  "location": "Le Five Paris 13",
                  "sideA": {"playerIds": %s},
                  "sideB": {"name": "Les Rouges", "playerIds": %s}
                }
                """.formatted(json(sideA), json(sideB)));

        assertThat(created).hasStatus(HttpStatus.CREATED);
        String location = created.getResponse().getHeader("Location");
        assertThat(location).isNotNull();

        MvcTestResult fetched = get(location).exchange();
        assertThat(fetched).hasStatusOk();
        assertThat(fetched).bodyJson().extractingPath("$.sportCode").isEqualTo("FOOTBALL");
        assertThat(fetched).bodyJson().extractingPath("$.playersPerSide").isEqualTo(5);
        assertThat(fetched).bodyJson().extractingPath("$.maxSubstitutes").isEqualTo(5);
        assertThat(fetched).bodyJson().extractingPath("$.createdBy").isEqualTo(creator);
        assertThat(fetched).bodyJson().extractingPath("$.sideA.referentId").isNull();
        assertThat(fetched).bodyJson().extractingPath("$.playerStats").asArray().isEmpty();
        assertThat(fetched).bodyJson().extractingPath("$.sideA.name").isNull();
        assertThat(fetched).bodyJson().extractingPath("$.sideB.name").isEqualTo("Les Rouges");
        assertThat(fetched).bodyJson().extractingPath("$.sideA.playerIds").asArray()
                .containsExactlyInAnyOrderElementsOf(sideA);
        assertThat(fetched).bodyJson().extractingPath("$.sideB.playerIds").asArray()
                .containsExactlyInAnyOrderElementsOf(sideB);
    }

    @Test
    void aCenterOfTheListGivesItsNameToTheLocation() {
        UUID center = TestCenters.create(jdbc, "Le Five", "Créteil");

        MvcTestResult created = createMatch("""
                {
                  "sportCode": "FOOTBALL",
                  "playedAt": "2026-11-26T19:00:00Z",
                  "location": "ignored when a center is picked",
                  "centerId": "%s",
                  "sideA": {"playerIds": %s},
                  "sideB": {"playerIds": %s}
                }
                """.formatted(center, json(createPlayers(5)), json(createPlayers(5))));

        assertThat(created).hasStatus(HttpStatus.CREATED);
        assertThat(created).bodyJson().extractingPath("$.centerId").isEqualTo(center.toString());
        assertThat(created).bodyJson().extractingPath("$.location").isEqualTo("Le Five, Créteil");
    }

    @Test
    void anUnknownCenterIsRefusedAndAFreeLocationHasNoCenter() {
        String body = """
                {
                  "sportCode": "FOOTBALL",
                  "playedAt": "2026-11-26T19:00:00Z",
                  "location": "Le terrain du lycée",
                  %s
                  "sideA": {"playerIds": %s},
                  "sideB": {"playerIds": %s}
                }
                """;
        assertThat(createMatch(body.formatted("\"centerId\": \"" + UUID.randomUUID() + "\",",
                json(createPlayers(5)), json(createPlayers(5))))).hasStatus(HttpStatus.BAD_REQUEST);

        MvcTestResult free = createMatch(body.formatted("", json(createPlayers(5)), json(createPlayers(5))));
        assertThat(free).bodyJson().extractingPath("$.centerId").isNull();
        assertThat(free).bodyJson().extractingPath("$.location").isEqualTo("Le terrain du lycée");
    }

    @Test
    void formatAndSubstitutesCanBeChosenPerMatch() {
        MvcTestResult created = createMatch("""
                {
                  "sportCode": "FOOTBALL",
                  "playedAt": "2026-11-26T19:00:00Z",
                  "playersPerSide": 7,
                  "maxSubstitutes": 0,
                  "sideA": {"playerIds": %s},
                  "sideB": {"playerIds": %s}
                }
                """.formatted(json(createPlayers(7)), json(createPlayers(7))));

        assertThat(created).hasStatus(HttpStatus.CREATED);
        assertThat(created).bodyJson().extractingPath("$.playersPerSide").isEqualTo(7);
        assertThat(created).bodyJson().extractingPath("$.maxSubstitutes").isEqualTo(0);
    }

    @Test
    void elevenASideIsAFootballFormat() {
        MvcTestResult created = createMatch("""
                {
                  "sportCode": "FOOTBALL",
                  "playedAt": "2026-11-26T19:00:00Z",
                  "playersPerSide": 11,
                  "sideA": {"playerIds": %s},
                  "sideB": {"playerIds": %s}
                }
                """.formatted(json(createPlayers(11)), json(createPlayers(11))));

        assertThat(created).hasStatus(HttpStatus.CREATED);
        assertThat(created).bodyJson().extractingPath("$.playersPerSide").isEqualTo(11);
    }

    @Test
    void rejectsFormatTheSportDoesNotAllow() {
        MvcTestResult result = createMatch("""
                {
                  "sportCode": "FOOTBALL",
                  "playedAt": "2026-11-26T19:00:00Z",
                  "playersPerSide": 6,
                  "sideA": {"playerIds": %s},
                  "sideB": {"playerIds": %s}
                }
                """.formatted(json(createPlayers(6)), json(createPlayers(6))));

        assertThat(result).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(result).bodyJson().extractingPath("$.detail").asString()
                .contains("6 players per side is not a format of FOOTBALL, choose one of [5, 7, 8, 11]");
    }

    @Test
    void rejectsSideLargerThanStartersPlusSubstitutes() {
        MvcTestResult result = createMatch("""
                {
                  "sportCode": "FOOTBALL",
                  "playedAt": "2026-11-26T19:00:00Z",
                  "maxSubstitutes": 1,
                  "sideA": {"playerIds": %s},
                  "sideB": {"playerIds": %s}
                }
                """.formatted(json(createPlayers(7)), json(createPlayers(5))));

        assertThat(result).hasStatus(HttpStatus.BAD_REQUEST)
                .hasContentType(MediaType.APPLICATION_PROBLEM_JSON);
        assertThat(result).bodyJson().extractingPath("$.detail").asString().contains("at most 6 allowed");
    }

    @Test
    void createsGuestsNamedOnASide() throws Exception {
        List<String> regulars = createPlayers(3);

        MvcTestResult created = createMatch("""
                {
                  "sportCode": "FOOTBALL",
                  "playedAt": "2026-11-26T19:00:00Z",
                  "sideA": {"playerIds": %s},
                  "sideB": {"playerIds": %s, "guestNames": ["Karim", "Max"]}
                }
                """.formatted(json(createPlayers(5)), json(regulars)));

        assertThat(created).hasStatus(HttpStatus.CREATED);
        List<String> guests = guestIds(created, regulars);
        assertThat(guests).hasSize(2);
        for (String guestId : guests) {
            MvcTestResult guest = get("/api/players/" + guestId).exchange();
            assertThat(guest).bodyJson().extractingPath("$.guest").isEqualTo(true);
            assertThat(guest).bodyJson().extractingPath("$.displayName").asString().isIn("Karim", "Max");
        }
    }

    @Test
    void guestsComeBackByIdInALaterMatch() throws Exception {
        List<String> regulars = createPlayers(4);
        MvcTestResult first = createMatch("""
                {
                  "sportCode": "FOOTBALL",
                  "playedAt": "2026-11-19T19:00:00Z",
                  "sideA": {"playerIds": %s},
                  "sideB": {"playerIds": %s, "guestNames": ["Karim"]}
                }
                """.formatted(json(createPlayers(5)), json(regulars)));
        String karim = guestIds(first, regulars).getFirst();

        MvcTestResult second = createMatch("""
                {
                  "sportCode": "FOOTBALL",
                  "playedAt": "2026-11-26T19:00:00Z",
                  "sideA": {"playerIds": %s},
                  "sideB": {"playerIds": %s}
                }
                """.formatted(json(createPlayers(5)), json(withId(createPlayers(4), karim))));

        assertThat(second).hasStatus(HttpStatus.CREATED);
        assertThat(second).bodyJson().extractingPath("$.sideB.playerIds").asArray().contains(karim);
    }

    @Test
    void rejectsSideShorterThanTheFormat() {
        MvcTestResult result = createMatch("""
                {
                  "sportCode": "FOOTBALL",
                  "playedAt": "2026-11-26T19:00:00Z",
                  "sideA": {"playerIds": %s},
                  "sideB": {"playerIds": %s}
                }
                """.formatted(json(createPlayers(5)), json(createPlayers(2))));

        assertThat(result).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(result).bodyJson().extractingPath("$.detail").asString()
                .contains("at least 5 needed, guests and invited players included");
    }

    @Test
    void rejectsBlankGuestName() {
        MvcTestResult result = createMatch("""
                {
                  "sportCode": "FOOTBALL",
                  "playedAt": "2026-11-26T19:00:00Z",
                  "sideA": {"playerIds": %s},
                  "sideB": {"playerIds": %s, "guestNames": ["  "]}
                }
                """.formatted(json(createPlayers(5)), json(createPlayers(4))));

        assertThat(result).hasStatus(HttpStatus.BAD_REQUEST);
    }

    @Test
    void rejectsUnknownPlayers() {
        String unknown = UUID.randomUUID().toString();

        MvcTestResult result = createMatch("""
                {
                  "sportCode": "FOOTBALL",
                  "playedAt": "2026-11-26T19:00:00Z",
                  "sideA": {"playerIds": %s},
                  "sideB": {"playerIds": ["%s"]}
                }
                """.formatted(json(createPlayers(1)), unknown));

        assertThat(result).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(result).bodyJson().extractingPath("$.unknownPlayerIds").asArray().containsExactly(unknown);
    }

    @Test
    void rejectsUnknownSport() {
        MvcTestResult result = createMatch("""
                {
                  "sportCode": "CURLING",
                  "playedAt": "2026-11-26T19:00:00Z",
                  "sideA": {"playerIds": %s},
                  "sideB": {"playerIds": %s}
                }
                """.formatted(json(createPlayers(1)), json(createPlayers(1))));

        assertThat(result).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(result).bodyJson().extractingPath("$.detail").asString().contains("CURLING");
    }

    @Test
    void rejectsMissingFields() {
        assertThat(createMatch("{\"sportCode\": \"FOOTBALL\"}"))
                .hasStatus(HttpStatus.BAD_REQUEST)
                .hasContentType(MediaType.APPLICATION_PROBLEM_JSON);
    }

    @Test
    void requiresALoggedInPlayer() {
        MvcTestResult result = mvc.post().uri("/api/matches")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {
                          "sportCode": "FOOTBALL",
                          "playedAt": "2026-11-26T19:00:00Z",
                          "sideA": {"playerIds": %s},
                          "sideB": {"playerIds": %s}
                        }
                        """.formatted(json(createPlayers(5)), json(createPlayers(5))))
                .exchange();

        assertThat(result).hasStatus(HttpStatus.UNAUTHORIZED);
    }

    @Test
    void storesTheReferentOfEachSide() throws Exception {
        List<String> sideA = createPlayers(5);
        List<String> sideB = createPlayers(5);

        String matchId = createMatchWithReferents(sideA, sideA.get(2), sideB, null);

        MvcTestResult fetched = get("/api/matches/" + matchId).exchange();
        assertThat(fetched).bodyJson().extractingPath("$.sideA.referentId").isEqualTo(sideA.get(2));
        assertThat(fetched).bodyJson().extractingPath("$.sideB.referentId").isNull();
    }

    @Test
    void referentMustPlayOnTheirSide() {
        List<String> sideA = createPlayers(5);

        MvcTestResult result = createMatch("""
                {
                  "sportCode": "FOOTBALL",
                  "playedAt": "2026-11-26T19:00:00Z",
                  "sideA": {"playerIds": %s},
                  "sideB": {"playerIds": %s, "referentId": "%s"}
                }
                """.formatted(json(sideA), json(createPlayers(5)), sideA.getFirst()));

        assertThat(result).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(result).bodyJson().extractingPath("$.detail").asString().contains("must play on that side");
    }

    @Test
    void guestCannotBeAReferent() throws Exception {
        List<String> regulars = createPlayers(4);
        MvcTestResult first = createMatch("""
                {
                  "sportCode": "FOOTBALL",
                  "playedAt": "2026-11-19T19:00:00Z",
                  "sideA": {"playerIds": %s},
                  "sideB": {"playerIds": %s, "guestNames": ["Karim"]}
                }
                """.formatted(json(createPlayers(5)), json(regulars)));
        String karim = guestIds(first, regulars).getFirst();

        MvcTestResult result = createMatch("""
                {
                  "sportCode": "FOOTBALL",
                  "playedAt": "2026-11-26T19:00:00Z",
                  "sideA": {"playerIds": %s},
                  "sideB": {"playerIds": %s, "referentId": "%s"}
                }
                """.formatted(json(createPlayers(5)), json(withId(createPlayers(4), karim)), karim));

        assertThat(result).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(result).bodyJson().extractingPath("$.detail").asString().contains("guest cannot be a side referent");
    }

    @Test
    void tokenOfAnUnknownPlayerIsRejected() {
        String unknown = UUID.randomUUID().toString();

        MvcTestResult result = mvc.post().uri("/api/matches")
                .contentType(MediaType.APPLICATION_JSON)
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(unknown))
                .content("""
                        {
                          "sportCode": "FOOTBALL",
                          "playedAt": "2026-11-26T19:00:00Z",
                          "sideA": {"playerIds": %s},
                          "sideB": {"playerIds": %s}
                        }
                        """.formatted(json(createPlayers(5)), json(createPlayers(5))))
                .exchange();

        assertThat(result).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(result).bodyJson().extractingPath("$.unknownPlayerIds").asArray().containsExactly(unknown);
    }

    @Test
    void unknownMatchIsNotFound() {
        assertThat(get("/api/matches/" + UUID.randomUUID()).exchange())
                .hasStatus(HttpStatus.NOT_FOUND);
    }

    @Test
    void creatorEntersTheScore() throws Exception {
        String matchId = createFullMatch(createPlayers(5), createPlayers(5), List.of());

        MvcTestResult result = putScore(matchId, creator, "[{\"sideA\": 4, \"sideB\": 2}]");

        assertThat(result).hasStatusOk();
        assertThat(result).bodyJson().extractingPath("$.score.periods[0].sideA").isEqualTo(4);
        assertThat(result).bodyJson().extractingPath("$.score.periods[0].sideB").isEqualTo(2);
        assertThat(result).bodyJson().extractingPath("$.score.enteredBy").isEqualTo(creator);
        assertThat(get("/api/matches/" + matchId).exchange())
                .bodyJson().extractingPath("$.score.periods[0].sideA").isEqualTo(4);
    }

    @Test
    void matchWithoutScoreHasNullScore() throws Exception {
        String matchId = createFullMatch(createPlayers(5), createPlayers(5), List.of());

        assertThat(get("/api/matches/" + matchId).exchange())
                .bodyJson().extractingPath("$.score").isNull();
    }

    @Test
    void guestCannotEnterTheScore() throws Exception {
        List<String> regulars = createPlayers(4);
        MvcTestResult created = createMatch("""
                {
                  "sportCode": "FOOTBALL",
                  "playedAt": "2026-11-26T19:00:00Z",
                  "sideA": {"playerIds": %s},
                  "sideB": {"playerIds": %s, "guestNames": ["Karim"]}
                }
                """.formatted(json(createPlayers(5)), json(regulars)));
        String matchId = JsonPath.read(created.getResponse().getContentAsString(), "$.id");
        String karim = guestIds(created, regulars).getFirst();

        MvcTestResult result = putScore(matchId, karim, "[{\"sideA\": 1, \"sideB\": 0}]");

        assertThat(result).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(result).bodyJson().extractingPath("$.detail").asString().contains("Only a side referent");
    }

    @Test
    void playerWhoManagesNoSideCannotEnterTheScore() throws Exception {
        List<String> sideA = createPlayers(5);
        String matchId = createFullMatch(sideA, createPlayers(5), List.of());

        MvcTestResult result = putScore(matchId, sideA.getFirst(), "[{\"sideA\": 1, \"sideB\": 0}]");

        assertThat(result).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(result).bodyJson().extractingPath("$.detail").asString().contains("Only a side referent");
    }

    @Test
    void referentEntersTheScore() throws Exception {
        List<String> sideB = createPlayers(5);
        String matchId = createMatchWithReferents(createPlayers(5), null, sideB, sideB.getFirst());

        MvcTestResult result = putScore(matchId, sideB.getFirst(), "[{\"sideA\": 0, \"sideB\": 1}]");

        assertThat(result).hasStatusOk();
        assertThat(result).bodyJson().extractingPath("$.score.enteredBy").isEqualTo(sideB.getFirst());
    }

    @Test
    void scoreCannotDropBelowTheGoalsAlreadyEntered() throws Exception {
        List<String> sideA = createPlayers(5);
        String matchId = createFullMatch(sideA, createPlayers(5), List.of());
        putScore(matchId, creator, "[{\"sideA\": 3, \"sideB\": 0}]");
        putStats(matchId, sideA.getFirst(), creator, "{\"GOALS\": 3}");

        MvcTestResult result = putScore(matchId, creator, "[{\"sideA\": 2, \"sideB\": 0}]");

        assertThat(result).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(result).bodyJson().extractingPath("$.detail").asString()
                .contains("Side A players have 3 goals in total, more than the side's score of 2");
        assertThat(get("/api/matches/" + matchId).exchange())
                .bodyJson().extractingPath("$.score.periods[0].sideA").isEqualTo(3);
    }

    @Test
    void footballScoreHasExactlyOnePeriod() throws Exception {
        List<String> sideA = createPlayers(5);
        String matchId = createFullMatch(sideA, createPlayers(5), List.of());

        MvcTestResult result = putScore(matchId, creator,
                "[{\"sideA\": 1, \"sideB\": 0}, {\"sideA\": 2, \"sideB\": 2}]");

        assertThat(result).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(result).bodyJson().extractingPath("$.detail").asString().contains("exactly one period");
    }

    @Test
    void rejectsNegativeScore() throws Exception {
        List<String> sideA = createPlayers(5);
        String matchId = createFullMatch(sideA, createPlayers(5), List.of());

        assertThat(putScore(matchId, creator, "[{\"sideA\": -1, \"sideB\": 0}]"))
                .hasStatus(HttpStatus.BAD_REQUEST);
    }

    @Test
    void scoreOfUnknownMatchIsNotFound() {
        assertThat(putScore(UUID.randomUUID().toString(), UUID.randomUUID().toString(), "[{\"sideA\": 1, \"sideB\": 0}]"))
                .hasStatus(HttpStatus.NOT_FOUND);
    }

    @Test
    void creatorEntersAPlayersStats() throws Exception {
        List<String> sideA = createPlayers(5);
        String matchId = createFullMatch(sideA, createPlayers(5), List.of());
        putScore(matchId, creator, "[{\"sideA\": 3, \"sideB\": 1}]");

        MvcTestResult result = putStats(matchId, sideA.getFirst(), creator, "{\"GOALS\": 2, \"ASSISTS\": 1}");

        assertThat(result).hasStatusOk();
        assertThat(result).bodyJson().extractingPath("$.playerStats[0].playerId").isEqualTo(sideA.getFirst());
        assertThat(result).bodyJson().extractingPath("$.playerStats[0].stats.GOALS").isEqualTo(2);
        assertThat(result).bodyJson().extractingPath("$.playerStats[0].stats.ASSISTS").isEqualTo(1);
        assertThat(result).bodyJson().extractingPath("$.playerStats[0].enteredBy").isEqualTo(creator);
        assertThat(get("/api/matches/" + matchId).exchange())
                .bodyJson().extractingPath("$.playerStats[0].stats.GOALS").isEqualTo(2);
    }

    @Test
    void referentCorrectsATeammatesStats() throws Exception {
        List<String> sideB = createPlayers(5);
        String referent = sideB.getFirst();
        String matchId = createMatchWithReferents(createPlayers(5), null, sideB, referent);
        putScore(matchId, creator, "[{\"sideA\": 0, \"sideB\": 2}]");
        putStats(matchId, sideB.get(1), referent, "{\"GOALS\": 2, \"ASSISTS\": 0}");

        MvcTestResult result = putStats(matchId, sideB.get(1), referent, "{\"GOALS\": 1}");

        assertThat(result).hasStatusOk();
        assertThat(result).bodyJson().extractingPath("$.playerStats[0].stats").isEqualTo(Map.of("GOALS", 1));
    }

    @Test
    void referentCannotEnterTheOtherSidesStats() throws Exception {
        List<String> sideA = createPlayers(5);
        List<String> sideB = createPlayers(5);
        String matchId = createMatchWithReferents(sideA, null, sideB, sideB.getFirst());
        putScore(matchId, creator, "[{\"sideA\": 1, \"sideB\": 0}]");

        MvcTestResult result = putStats(matchId, sideA.getFirst(), sideB.getFirst(), "{\"GOALS\": 1}");

        assertThat(result).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(result).bodyJson().extractingPath("$.detail").asString().contains("Only the referent of side A");
    }

    @Test
    void statsNeedTheScoreFirst() throws Exception {
        List<String> sideA = createPlayers(5);
        String matchId = createFullMatch(sideA, createPlayers(5), List.of());

        MvcTestResult result = putStats(matchId, sideA.getFirst(), creator, "{\"GOALS\": 1}");

        assertThat(result).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(result).bodyJson().extractingPath("$.detail").asString().contains("Enter the score before");
    }

    @Test
    void sideGoalsCannotExceedItsScore() throws Exception {
        List<String> sideA = createPlayers(5);
        String matchId = createFullMatch(sideA, createPlayers(5), List.of());
        putScore(matchId, creator, "[{\"sideA\": 2, \"sideB\": 0}]");
        putStats(matchId, sideA.get(0), creator, "{\"GOALS\": 2}");

        MvcTestResult result = putStats(matchId, sideA.get(1), creator, "{\"GOALS\": 1}");

        assertThat(result).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(result).bodyJson().extractingPath("$.detail").asString()
                .contains("Side A players have 3 goals in total, more than the side's score of 2");
    }

    @Test
    void playerGoalsAndAssistsCannotExceedTheSideScore() throws Exception {
        List<String> sideA = createPlayers(5);
        String matchId = createFullMatch(sideA, createPlayers(5), List.of());
        putScore(matchId, creator, "[{\"sideA\": 7, \"sideB\": 0}]");

        // Nobody assists their own goal: 7 goals and 7 assists would need 14 goals.
        MvcTestResult result = putStats(matchId, sideA.getFirst(), creator, "{\"GOALS\": 7, \"ASSISTS\": 7}");

        assertThat(result).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(result).bodyJson().extractingPath("$.detail").asString()
                .contains("A player has 7 goals and 7 assists, more than their side's score of 7");
        assertThat(putStats(matchId, sideA.getFirst(), creator, "{\"GOALS\": 4, \"ASSISTS\": 3}"))
                .hasStatusOk();
    }

    @Test
    void sideAssistsCannotExceedItsScore() throws Exception {
        List<String> sideA = createPlayers(5);
        String matchId = createFullMatch(sideA, createPlayers(5), List.of());
        putScore(matchId, creator, "[{\"sideA\": 2, \"sideB\": 0}]");
        putStats(matchId, sideA.get(0), creator, "{\"GOALS\": 0, \"ASSISTS\": 2}");

        MvcTestResult result = putStats(matchId, sideA.get(1), creator, "{\"GOALS\": 0, \"ASSISTS\": 1}");

        assertThat(result).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(result).bodyJson().extractingPath("$.detail").asString()
                .contains("Side A players have 3 assists in total, more than the side's score of 2");
    }

    @Test
    void scoreCannotDropBelowAPlayersGoalsAndAssists() throws Exception {
        List<String> sideA = createPlayers(5);
        String matchId = createFullMatch(sideA, createPlayers(5), List.of());
        putScore(matchId, creator, "[{\"sideA\": 4, \"sideB\": 0}]");
        putStats(matchId, sideA.getFirst(), creator, "{\"GOALS\": 2, \"ASSISTS\": 2}");

        MvcTestResult result = putScore(matchId, creator, "[{\"sideA\": 3, \"sideB\": 0}]");

        assertThat(result).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(result).bodyJson().extractingPath("$.detail").asString()
                .contains("more than their side's score of 3");
    }

    /** #373: goals and assists are both optional, and null says nobody remembers. */
    @Test
    void everyStatIsOptionalAndMayBeUnknown() throws Exception {
        List<String> sideA = createPlayers(5);
        String matchId = createFullMatch(sideA, createPlayers(5), List.of());
        putScore(matchId, creator, "[{\"sideA\": 1, \"sideB\": 0}]");

        assertThat(putStats(matchId, sideA.getFirst(), creator, "{\"ASSISTS\": 1}")).hasStatusOk();
        MvcTestResult unknown = putStats(matchId, sideA.get(1), creator, "{\"GOALS\": null, \"ASSISTS\": null}");

        assertThat(unknown).hasStatusOk();
        assertThat(unknown).bodyJson().extractingPath("$.playerStats[?(@.playerId == '" + sideA.get(1) + "')].stats")
                .asArray().singleElement().asInstanceOf(org.assertj.core.api.InstanceOfAssertFactories.MAP)
                .containsEntry("GOALS", null).containsEntry("ASSISTS", null);
    }

    @Test
    void rejectsStatsUnknownForTheSport() throws Exception {
        List<String> sideA = createPlayers(5);
        String matchId = createFullMatch(sideA, createPlayers(5), List.of());
        putScore(matchId, creator, "[{\"sideA\": 1, \"sideB\": 0}]");

        MvcTestResult result = putStats(matchId, sideA.getFirst(), creator, "{\"GOALS\": 1, \"ACES\": 3}");

        assertThat(result).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(result).bodyJson().extractingPath("$.detail").asString().contains("Unknown stats for FOOTBALL: [ACES]");
    }

    @Test
    void rejectsNegativeStats() throws Exception {
        List<String> sideA = createPlayers(5);
        String matchId = createFullMatch(sideA, createPlayers(5), List.of());
        putScore(matchId, creator, "[{\"sideA\": 1, \"sideB\": 0}]");

        assertThat(putStats(matchId, sideA.getFirst(), creator, "{\"GOALS\": -1}"))
                .hasStatus(HttpStatus.BAD_REQUEST);
    }

    @Test
    void statsOfUnknownMatchAreNotFound() {
        assertThat(putStats(UUID.randomUUID().toString(), UUID.randomUUID().toString(), creator, "{\"GOALS\": 1}"))
                .hasStatus(HttpStatus.NOT_FOUND);
    }

    /** Creates a 5v5 football match played in the past and returns its id. */
    private String createFullMatch(List<String> sideA, List<String> sideB, List<String> guestNamesB) throws Exception {
        MvcTestResult created = createMatch("""
                {
                  "sportCode": "FOOTBALL",
                  "playedAt": "2026-11-26T19:00:00Z",
                  "sideA": {"playerIds": %s},
                  "sideB": {"playerIds": %s, "guestNames": %s}
                }
                """.formatted(json(sideA), json(sideB), json(guestNamesB)));
        assertThat(created).hasStatus(HttpStatus.CREATED);
        return JsonPath.read(created.getResponse().getContentAsString(), "$.id");
    }

    /** Creates a 5v5 football match with optional referents (null: the creator manages the side). */
    private String createMatchWithReferents(List<String> sideA, String referentA, List<String> sideB, String referentB)
            throws Exception {
        MvcTestResult created = createMatch("""
                {
                  "sportCode": "FOOTBALL",
                  "playedAt": "2026-11-26T19:00:00Z",
                  "sideA": {"playerIds": %s, "referentId": %s},
                  "sideB": {"playerIds": %s, "referentId": %s}
                }
                """.formatted(json(sideA), jsonOrNull(referentA), json(sideB), jsonOrNull(referentB)));
        assertThat(created).hasStatus(HttpStatus.CREATED);
        return JsonPath.read(created.getResponse().getContentAsString(), "$.id");
    }

    private MvcTestResult putStats(String matchId, String playerId, String enteredBy, String stats) {
        return mvc.put().uri("/api/matches/" + matchId + "/players/" + playerId + "/stats")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(enteredBy))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"stats\": " + stats + "}")
                .exchange();
    }

    private MvcTestResult putScore(String matchId, String enteredBy, String periods) {
        return mvc.put().uri("/api/matches/" + matchId + "/score")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(enteredBy))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"periods\": " + periods + "}")
                .exchange();
    }

    /** GET as the creator: every route needs a logged-in player. */
    private MockMvcTester.MockMvcRequestBuilder get(String uri) {
        return mvc.get().uri(uri).header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(creator));
    }

    /** Posts a match as {@link #creator}, the logged-in player. */
    private MvcTestResult createMatch(String body) {
        testFriends.befriendAllIn(creator, body);
        return mvc.post().uri("/api/matches")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(creator))
                .contentType(MediaType.APPLICATION_JSON)
                .content(body)
                .exchange();
    }

    private List<String> createPlayers(int count) {
        return testPlayers.create(count);
    }

    /** Ids on side B that were not sent as existing players: the guests created by the match. */
    private static List<String> guestIds(MvcTestResult created, List<String> regulars) throws Exception {
        List<String> sideB = JsonPath.read(created.getResponse().getContentAsString(), "$.sideB.playerIds");
        return sideB.stream().filter(id -> !regulars.contains(id)).toList();
    }

    private static List<String> withId(List<String> ids, String id) {
        return Stream.concat(ids.stream(), Stream.of(id)).toList();
    }

    private static String jsonOrNull(String id) {
        return id == null ? "null" : "\"" + id + "\"";
    }

    private static String json(List<String> ids) {
        return ids.stream().map(id -> "\"" + id + "\"").collect(Collectors.joining(", ", "[", "]"));
    }
}
