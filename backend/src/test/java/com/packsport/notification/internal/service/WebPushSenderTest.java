package com.packsport.notification.internal.service;

import com.packsport.notification.internal.config.PushProperties;
import com.packsport.notification.internal.model.PushSubscription;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.startsWith;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.header;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;

/** One push handed to a push service (#380), against a fake one. */
class WebPushSenderTest {

    private static final String ENDPOINT = "https://fcm.googleapis.com/fcm/send/device-1";
    /** The browser keys of the RFC 8291 example. */
    private static final String P256DH =
            "BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4";
    private static final String AUTH = "BTBZMqHH6r4Tts7J_aSIgg";

    private final RestClient.Builder builder = RestClient.builder();
    private final MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
    private final WebPushSender sender = new WebPushSender(builder,
            properties(VapidTest.PUBLIC_KEY, VapidTest.PRIVATE_KEY),
            Clock.fixed(Instant.parse("2026-12-19T10:00:00Z"), ZoneOffset.UTC));

    @Test
    void postsTheEncryptedPushSignedWithVapid() {
        server.expect(requestTo(ENDPOINT))
                .andExpect(method(HttpMethod.POST))
                .andExpect(header("Authorization", startsWith("vapid t=")))
                .andExpect(header("TTL", "172800"))
                .andExpect(header("Content-Encoding", "aes128gcm"))
                .andExpect(header("Content-Type", "application/octet-stream"))
                .andRespond(withStatus(HttpStatus.CREATED));

        assertThat(sender.send(device(ENDPOINT), "{}".getBytes())).isEqualTo(WebPushSender.Outcome.DELIVERED);
        server.verify();
    }

    @Test
    void aSubscriptionTheServiceNoLongerKnowsIsGone() {
        server.expect(requestTo(ENDPOINT)).andRespond(withStatus(HttpStatus.GONE));
        server.expect(requestTo(ENDPOINT)).andRespond(withStatus(HttpStatus.NOT_FOUND));
        server.expect(requestTo(ENDPOINT)).andRespond(withStatus(HttpStatus.TOO_MANY_REQUESTS));

        assertThat(sender.send(device(ENDPOINT), "{}".getBytes())).isEqualTo(WebPushSender.Outcome.GONE);
        assertThat(sender.send(device(ENDPOINT), "{}".getBytes())).isEqualTo(WebPushSender.Outcome.GONE);
        assertThat(sender.send(device(ENDPOINT), "{}".getBytes())).isEqualTo(WebPushSender.Outcome.FAILED);
    }

    @Test
    void neverCallsAnAddressOutsideThePushServices() {
        assertThat(sender.send(device("https://internal.example/admin"), "{}".getBytes()))
                .isEqualTo(WebPushSender.Outcome.FAILED);
        server.verify();
    }

    @Test
    void sendsNothingWithoutKeys() {
        WebPushSender off = new WebPushSender(builder, properties("", ""), Clock.systemUTC());

        assertThat(off.enabled()).isFalse();
        assertThat(off.publicKey()).isEmpty();
        assertThat(off.send(device(ENDPOINT), "{}".getBytes())).isEqualTo(WebPushSender.Outcome.FAILED);
        server.verify();
    }

    private static PushSubscription device(String endpoint) {
        return new PushSubscription(UUID.randomUUID(), endpoint, P256DH, AUTH, null, Instant.now());
    }

    static PushProperties properties(String publicKey, String privateKey) {
        return new PushProperties(publicKey, privateKey, "mailto:contact@packsport.app",
                List.of("fcm.googleapis.com", "*.push.services.mozilla.com"), Duration.ofHours(48), 10);
    }
}
