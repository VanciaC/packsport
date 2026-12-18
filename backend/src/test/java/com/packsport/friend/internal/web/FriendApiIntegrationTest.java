package com.packsport.friend.internal.web;

import com.packsport.TestPlayers;
import com.packsport.TestcontainersConfiguration;
import com.packsport.account.internal.service.TokenService;
import com.packsport.player.PlayerDirectory;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;
import org.springframework.transaction.annotation.Transactional;

import static org.assertj.core.api.Assertions.assertThat;

/** End-to-end test of friends (#86): ask, accept by asking back, list, decline, unfriend. */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Transactional
class FriendApiIntegrationTest {

    @Autowired
    private MockMvcTester mvc;

    @Autowired
    private PlayerDirectory directory;

    @Autowired
    private TokenService tokens;

    private TestPlayers testPlayers;
    private String alice;
    private String bob;

    @BeforeEach
    void createPlayers() {
        testPlayers = new TestPlayers(directory, tokens);
        alice = testPlayers.create("Alice");
        bob = testPlayers.create("Bob");
    }

    @Test
    void askingThenAskingBackMakesFriends() {
        assertThat(put(alice, bob)).bodyJson().extractingPath("$.status").isEqualTo("REQUESTED");
        // Asking twice changes nothing.
        assertThat(put(alice, bob)).bodyJson().extractingPath("$.status").isEqualTo("REQUESTED");

        MvcTestResult bobsList = list(bob);
        assertThat(bobsList).bodyJson().extractingPath("$.incoming[0].playerId").isEqualTo(alice);
        assertThat(bobsList).bodyJson().extractingPath("$.friends.length()").isEqualTo(0);
        assertThat(list(alice)).bodyJson().extractingPath("$.outgoing[0].playerId").isEqualTo(bob);

        assertThat(put(bob, alice)).bodyJson().extractingPath("$.status").isEqualTo("FRIEND");

        assertThat(list(alice)).bodyJson().extractingPath("$.friends[0].displayName").isEqualTo("Bob");
        assertThat(list(bob)).bodyJson().extractingPath("$.friends[0].playerId").isEqualTo(alice);
        assertThat(list(bob)).bodyJson().extractingPath("$.incoming.length()").isEqualTo(0);
        // The one who asked asking again stays friends.
        assertThat(put(alice, bob)).bodyJson().extractingPath("$.status").isEqualTo("FRIEND");
    }

    @Test
    void theOneWhoAskedLearnsTheRequestWasAccepted() {
        put(alice, bob);
        assertThat(list(alice)).bodyJson().extractingPath("$.newlyAccepted").asArray().isEmpty();

        put(bob, alice);

        assertThat(list(alice)).bodyJson().extractingPath("$.newlyAccepted[0].playerId").isEqualTo(bob);
        // Bob accepted: he knows it already.
        assertThat(list(bob)).bodyJson().extractingPath("$.newlyAccepted").asArray().isEmpty();
        assertThat(mvc.post().uri("/api/me/friends/acceptances/seen")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(alice)).exchange())
                .hasStatus(HttpStatus.NO_CONTENT);
        assertThat(list(alice)).bodyJson().extractingPath("$.newlyAccepted").asArray().isEmpty();
        assertThat(list(alice)).bodyJson().extractingPath("$.friends[0].playerId").isEqualTo(bob);
    }

    @Test
    void declineCancelOrUnfriendRemovesTheLink() {
        put(alice, bob);
        assertThat(delete(bob, alice)).hasStatus(HttpStatus.NO_CONTENT);
        assertThat(list(alice)).bodyJson().extractingPath("$.outgoing.length()").isEqualTo(0);

        put(alice, bob);
        put(bob, alice);
        assertThat(delete(alice, bob)).hasStatus(HttpStatus.NO_CONTENT);
        assertThat(list(bob)).bodyJson().extractingPath("$.friends.length()").isEqualTo(0);

        assertThat(delete(alice, bob)).hasStatus(HttpStatus.NOT_FOUND);
    }

    @Test
    void aGuestOrOneselfCannotBeAFriend() {
        String guest = directory.registerGuest("Tonton").toString();

        assertThat(put(alice, guest)).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(put(alice, alice)).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(put(alice, "00000000-0000-0000-0000-000000000001")).hasStatus(HttpStatus.BAD_REQUEST);
    }

    private MvcTestResult put(String from, String to) {
        return mvc.put().uri("/api/me/friends/" + to)
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(from))
                .exchange();
    }

    private MvcTestResult delete(String from, String to) {
        return mvc.delete().uri("/api/me/friends/" + to)
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(from))
                .exchange();
    }

    private MvcTestResult list(String playerId) {
        return mvc.get().uri("/api/me/friends")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(playerId))
                .exchange();
    }
}
