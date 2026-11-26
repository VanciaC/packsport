package com.packsport.player.internal.web;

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

import static org.assertj.core.api.Assertions.assertThat;

/**
 * End-to-end test of the player API: full application context, real Postgres
 * (Testcontainers), no mocks. Each test runs in a transaction rolled back at the end,
 * which works because MockMvc handles the request on the test thread.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Transactional
class PlayerApiIntegrationTest {

    @Autowired
    private MockMvcTester mvc;

    @Test
    void createdPlayerCanBeFetchedAndListed() {
        MvcTestResult created = createPlayer("  Zizou  ");

        assertThat(created).hasStatus(HttpStatus.CREATED);
        assertThat(created).bodyJson().extractingPath("$.displayName").isEqualTo("Zizou");
        String location = created.getResponse().getHeader("Location");
        assertThat(location).isNotNull();

        assertThat(mvc.get().uri(location).exchange())
                .hasStatusOk()
                .bodyJson().extractingPath("$.displayName").isEqualTo("Zizou");

        assertThat(mvc.get().uri("/api/players").exchange())
                .hasStatusOk()
                .bodyJson().extractingPath("$[*].displayName").asArray().contains("Zizou");
    }

    @Test
    void rejectsInvalidBodyAsProblemDetail() {
        assertThat(createPlayer(""))
                .hasStatus(HttpStatus.BAD_REQUEST)
                .hasContentType(MediaType.APPLICATION_PROBLEM_JSON);
    }

    @Test
    void rejectsMalformedId() {
        assertThat(mvc.get().uri("/api/players/not-a-uuid").exchange())
                .hasStatus(HttpStatus.BAD_REQUEST);
    }

    private MvcTestResult createPlayer(String displayName) {
        return mvc.post().uri("/api/players")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"displayName\": \"" + displayName + "\"}")
                .exchange();
    }
}
