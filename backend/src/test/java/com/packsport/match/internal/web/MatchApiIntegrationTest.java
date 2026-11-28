package com.packsport.match.internal.web;

import com.packsport.TestcontainersConfiguration;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;
import java.util.stream.IntStream;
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

        MvcTestResult fetched = mvc.get().uri(location).exchange();
        assertThat(fetched).hasStatusOk();
        assertThat(fetched).bodyJson().extractingPath("$.sportCode").isEqualTo("FOOTBALL");
        assertThat(fetched).bodyJson().extractingPath("$.playersPerSide").isEqualTo(5);
        assertThat(fetched).bodyJson().extractingPath("$.maxSubstitutes").isEqualTo(5);
        assertThat(fetched).bodyJson().extractingPath("$.sideA.name").isNull();
        assertThat(fetched).bodyJson().extractingPath("$.sideB.name").isEqualTo("Les Rouges");
        assertThat(fetched).bodyJson().extractingPath("$.sideA.playerIds").asArray()
                .containsExactlyInAnyOrderElementsOf(sideA);
        assertThat(fetched).bodyJson().extractingPath("$.sideB.playerIds").asArray()
                .containsExactlyInAnyOrderElementsOf(sideB);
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
            MvcTestResult guest = mvc.get().uri("/api/players/" + guestId).exchange();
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
                .contains("at least 5 needed, guests included");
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
    void unknownMatchIsNotFound() {
        assertThat(mvc.get().uri("/api/matches/" + UUID.randomUUID()).exchange())
                .hasStatus(HttpStatus.NOT_FOUND);
    }

    @Test
    void attendingPlayerEntersTheScore() throws Exception {
        List<String> sideA = createPlayers(5);
        String matchId = createFullMatch(sideA, createPlayers(5), List.of());

        MvcTestResult result = putScore(matchId, sideA.getFirst(), "[{\"sideA\": 4, \"sideB\": 2}]");

        assertThat(result).hasStatusOk();
        assertThat(result).bodyJson().extractingPath("$.score.periods[0].sideA").isEqualTo(4);
        assertThat(result).bodyJson().extractingPath("$.score.periods[0].sideB").isEqualTo(2);
        assertThat(result).bodyJson().extractingPath("$.score.enteredBy").isEqualTo(sideA.getFirst());
        assertThat(mvc.get().uri("/api/matches/" + matchId).exchange())
                .bodyJson().extractingPath("$.score.periods[0].sideA").isEqualTo(4);
    }

    @Test
    void matchWithoutScoreHasNullScore() throws Exception {
        String matchId = createFullMatch(createPlayers(5), createPlayers(5), List.of());

        assertThat(mvc.get().uri("/api/matches/" + matchId).exchange())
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
        assertThat(result).bodyJson().extractingPath("$.detail").asString().contains("guest");
    }

    @Test
    void playerWhoDidNotAttendCannotEnterTheScore() throws Exception {
        String matchId = createFullMatch(createPlayers(5), createPlayers(5), List.of());
        String outsider = createPlayers(1).getFirst();

        assertThat(putScore(matchId, outsider, "[{\"sideA\": 1, \"sideB\": 0}]"))
                .hasStatus(HttpStatus.BAD_REQUEST);
    }

    @Test
    void footballScoreHasExactlyOnePeriod() throws Exception {
        List<String> sideA = createPlayers(5);
        String matchId = createFullMatch(sideA, createPlayers(5), List.of());

        MvcTestResult result = putScore(matchId, sideA.getFirst(),
                "[{\"sideA\": 1, \"sideB\": 0}, {\"sideA\": 2, \"sideB\": 2}]");

        assertThat(result).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(result).bodyJson().extractingPath("$.detail").asString().contains("exactly one period");
    }

    @Test
    void rejectsNegativeScore() throws Exception {
        List<String> sideA = createPlayers(5);
        String matchId = createFullMatch(sideA, createPlayers(5), List.of());

        assertThat(putScore(matchId, sideA.getFirst(), "[{\"sideA\": -1, \"sideB\": 0}]"))
                .hasStatus(HttpStatus.BAD_REQUEST);
    }

    @Test
    void scoreOfUnknownMatchIsNotFound() {
        assertThat(putScore(UUID.randomUUID().toString(), UUID.randomUUID().toString(), "[{\"sideA\": 1, \"sideB\": 0}]"))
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

    private MvcTestResult putScore(String matchId, String enteredBy, String periods) {
        return mvc.put().uri("/api/matches/" + matchId + "/score")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"enteredBy\": \"" + enteredBy + "\", \"periods\": " + periods + "}")
                .exchange();
    }

    private MvcTestResult createMatch(String body) {
        return mvc.post().uri("/api/matches")
                .contentType(MediaType.APPLICATION_JSON)
                .content(body)
                .exchange();
    }

    private List<String> createPlayers(int count) {
        return IntStream.rangeClosed(1, count)
                .mapToObj(i -> {
                    MvcTestResult result = mvc.post().uri("/api/players")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"displayName\": \"Player " + i + "\"}")
                            .exchange();
                    String location = result.getResponse().getHeader("Location");
                    return location.substring(location.lastIndexOf('/') + 1);
                })
                .toList();
    }

    /** Ids on side B that were not sent as existing players: the guests created by the match. */
    private static List<String> guestIds(MvcTestResult created, List<String> regulars) throws Exception {
        List<String> sideB = JsonPath.read(created.getResponse().getContentAsString(), "$.sideB.playerIds");
        return sideB.stream().filter(id -> !regulars.contains(id)).toList();
    }

    private static List<String> withId(List<String> ids, String id) {
        return Stream.concat(ids.stream(), Stream.of(id)).toList();
    }

    private static String json(List<String> ids) {
        return ids.stream().map(id -> "\"" + id + "\"").collect(Collectors.joining(", ", "[", "]"));
    }
}
