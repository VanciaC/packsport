package com.packsport.notification.internal.web;

import com.jayway.jsonpath.JsonPath;
import com.packsport.TestPlayers;
import com.packsport.TestcontainersConfiguration;
import com.packsport.account.internal.service.TokenService;
import com.packsport.notification.internal.repository.PushPreferencesRepository;
import com.packsport.notification.internal.repository.PushSubscriptionRepository;
import com.packsport.player.PlayerDeleting;
import com.packsport.player.PlayerDirectory;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;
import org.springframework.transaction.annotation.Transactional;

import java.util.Map;
import java.util.UUID;
import java.util.stream.IntStream;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * The devices and push choices of a player (#380). No VAPID key in tests: the server sends no
 * push, but devices and choices are kept all the same. Each test is rolled back.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Transactional
class MyPushApiIntegrationTest {

    /** The browser keys of the RFC 8291 example: a real P-256 point and a 16-byte secret. */
    private static final String P256DH =
            "BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4";
    private static final String AUTH = "BTBZMqHH6r4Tts7J_aSIgg";

    @Autowired
    private MockMvcTester mvc;

    @Autowired
    private PlayerDirectory directory;

    @Autowired
    private TokenService tokens;

    @Autowired
    private PushSubscriptionRepository subscriptions;

    @Autowired
    private PushPreferencesRepository preferences;

    @Autowired
    private ApplicationEventPublisher events;

    private TestPlayers players;
    private String zizou;
    private String endpoint;

    @BeforeEach
    void setUp() {
        players = new TestPlayers(directory, tokens);
        zizou = players.create("Zizou");
        endpoint = "https://fcm.googleapis.com/fcm/send/" + UUID.randomUUID();
    }

    @Test
    void registersTheDeviceOnceEvenWhenSentAgain() {
        assertThat(register(zizou, endpoint, P256DH, AUTH)).hasStatus(HttpStatus.NO_CONTENT);
        assertThat(register(zizou, endpoint, P256DH, AUTH)).hasStatus(HttpStatus.NO_CONTENT);

        assertThat(subscriptions.findByPlayerIdOrderByLastUsedAtDesc(UUID.fromString(zizou)))
                .singleElement()
                .satisfies(device -> {
                    assertThat(device.getEndpoint()).isEqualTo(endpoint);
                    assertThat(device.getUserAgent()).isEqualTo("Mozilla/5.0 (Android)");
                });
    }

    @Test
    void aBrowserLoggedInWithAnotherPlayerNowReceivesTheirPushes() {
        String titi = players.create("Titi");
        register(zizou, endpoint, P256DH, AUTH);

        register(titi, endpoint, P256DH, AUTH);

        assertThat(subscriptions.findByPlayerIdOrderByLastUsedAtDesc(UUID.fromString(zizou))).isEmpty();
        assertThat(subscriptions.findByPlayerIdOrderByLastUsedAtDesc(UUID.fromString(titi))).hasSize(1);
    }

    @Test
    void refusesAnEndpointOutsideThePushServices() {
        MvcTestResult result = register(zizou, "https://localhost:8080/actuator/shutdown", P256DH, AUTH);

        assertThat(result).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(result).bodyJson().extractingPath("$.detail").isEqualTo("Unknown push service");
    }

    @Test
    void refusesKeysABrowserWouldNotGive() {
        assertThat(register(zizou, endpoint, "BAAA", AUTH)).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(register(zizou, endpoint, P256DH, "c2hvcnQ")).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(register(zizou, endpoint, "%%%", AUTH)).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(mvc.post().uri("/api/me/push-subscriptions").header(HttpHeaders.AUTHORIZATION, players.bearer(zizou))
                .contentType(MediaType.APPLICATION_JSON).content("{\"endpoint\": \"" + endpoint + "\"}").exchange())
                .hasStatus(HttpStatus.BAD_REQUEST);
    }

    @Test
    void keepsTheTenMostRecentDevices() {
        IntStream.range(0, 11).forEach(i ->
                register(zizou, "https://fcm.googleapis.com/fcm/send/" + UUID.randomUUID(), P256DH, AUTH));

        assertThat(subscriptions.findByPlayerIdOrderByLastUsedAtDesc(UUID.fromString(zizou))).hasSize(10);
    }

    @Test
    void forgetsTheDeviceButOnlyForItsPlayer() {
        register(zizou, endpoint, P256DH, AUTH);
        String titi = players.create("Titi");

        assertThat(unregister(titi, endpoint)).hasStatus(HttpStatus.NO_CONTENT);
        assertThat(subscriptions.findByEndpoint(endpoint)).isPresent();

        assertThat(unregister(zizou, endpoint)).hasStatus(HttpStatus.NO_CONTENT);
        assertThat(subscriptions.findByEndpoint(endpoint)).isEmpty();
        assertThat(unregister(zizou, endpoint)).hasStatus(HttpStatus.NO_CONTENT);
    }

    @Test
    void everyCategoryIsOnUntilTurnedOff() throws Exception {
        assertThat(preferences(zizou)).isEqualTo(Map.of(
                "MATCHES", true, "RATINGS", true, "FRIENDS_AND_TEAMS", true, "CARD_AND_BADGES", true));

        MvcTestResult updated = mvc.put().uri("/api/me/push-preferences")
                .header(HttpHeaders.AUTHORIZATION, players.bearer(zizou))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"categories\": {\"RATINGS\": false, \"CARD_AND_BADGES\": false}}")
                .exchange();

        assertThat(updated).hasStatus(HttpStatus.OK);
        Map<String, Boolean> expected = Map.of(
                "MATCHES", true, "RATINGS", false, "FRIENDS_AND_TEAMS", true, "CARD_AND_BADGES", false);
        assertThat(JsonPath.<Map<String, Boolean>>read(updated.getResponse().getContentAsString(), "$.categories"))
                .isEqualTo(expected);
        assertThat(preferences(zizou)).isEqualTo(expected);
    }

    @Test
    void refusesAnUnknownCategory() {
        assertThat(mvc.put().uri("/api/me/push-preferences").header(HttpHeaders.AUTHORIZATION, players.bearer(zizou))
                .contentType(MediaType.APPLICATION_JSON).content("{\"categories\": {\"SPAM\": true}}").exchange())
                .hasStatus(HttpStatus.BAD_REQUEST);
    }

    @Test
    void withoutVapidKeysTheServerSendsNoPush() {
        assertThat(mvc.get().uri("/api/push/public-key").header(HttpHeaders.AUTHORIZATION, players.bearer(zizou))
                .exchange()).hasStatus(HttpStatus.NOT_FOUND);
        assertThat(mvc.post().uri("/api/me/push-test").header(HttpHeaders.AUTHORIZATION, players.bearer(zizou))
                .exchange()).hasStatus(HttpStatus.NOT_FOUND);
    }

    @Test
    void theDevicesAndChoicesGoWithTheAccount() {
        register(zizou, endpoint, P256DH, AUTH);
        mvc.put().uri("/api/me/push-preferences").header(HttpHeaders.AUTHORIZATION, players.bearer(zizou))
                .contentType(MediaType.APPLICATION_JSON).content("{\"categories\": {\"MATCHES\": false}}").exchange();

        events.publishEvent(new PlayerDeleting(UUID.fromString(zizou)));

        assertThat(subscriptions.findByEndpoint(endpoint)).isEmpty();
        assertThat(preferences.findById(UUID.fromString(zizou))).isEmpty();
    }

    @Test
    void needsToBeLoggedIn() {
        assertThat(mvc.get().uri("/api/me/push-preferences").exchange()).hasStatus(HttpStatus.UNAUTHORIZED);
        assertThat(mvc.post().uri("/api/me/push-subscriptions").exchange()).hasStatus(HttpStatus.UNAUTHORIZED);
    }

    private MvcTestResult register(String player, String endpoint, String p256dh, String auth) {
        return mvc.post().uri("/api/me/push-subscriptions")
                .header(HttpHeaders.AUTHORIZATION, players.bearer(player))
                .header(HttpHeaders.USER_AGENT, "Mozilla/5.0 (Android)")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"endpoint": "%s", "expirationTime": null, "keys": {"p256dh": "%s", "auth": "%s"}}"""
                        .formatted(endpoint, p256dh, auth))
                .exchange();
    }

    private MvcTestResult unregister(String player, String endpoint) {
        return mvc.delete().uri("/api/me/push-subscriptions").param("endpoint", endpoint)
                .header(HttpHeaders.AUTHORIZATION, players.bearer(player))
                .exchange();
    }

    private Map<String, Boolean> preferences(String player) throws Exception {
        MvcTestResult result = mvc.get().uri("/api/me/push-preferences")
                .header(HttpHeaders.AUTHORIZATION, players.bearer(player)).exchange();
        return JsonPath.read(result.getResponse().getContentAsString(), "$.categories");
    }
}
