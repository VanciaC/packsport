package com.packsport.match.internal.web;

import com.packsport.TestcontainersConfiguration;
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
        List<String> sideB = createPlayers(4);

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

    private static String json(List<String> ids) {
        return ids.stream().map(id -> "\"" + id + "\"").collect(Collectors.joining(", ", "[", "]"));
    }
}
