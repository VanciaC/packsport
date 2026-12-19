package com.packsport.notification.internal.service;

import com.packsport.notification.internal.config.PushProperties;
import com.packsport.notification.internal.model.PushSubscription;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.net.URI;
import java.time.Clock;
import java.time.Duration;
import java.util.Optional;

/**
 * Hands an encrypted push to the browser's push service (#380): one POST to the subscription's
 * endpoint, signed with VAPID. Off (nothing sent) when no VAPID key is configured.
 */
@Component
class WebPushSender {

    /** What became of one push. */
    enum Outcome {
        /** The push service took it: it reaches the device now, or when it comes back online. */
        DELIVERED,
        /** The subscription no longer exists (unsubscribed, app uninstalled): forget it. */
        GONE,
        /** Refused or unreachable for another reason: logged, the subscription is kept. */
        FAILED
    }

    private static final Logger log = LoggerFactory.getLogger(WebPushSender.class);

    private final RestClient http;
    private final PushEndpointPolicy policy;
    private final Optional<Vapid> vapid;
    private final Duration ttl;
    private final Clock clock;

    @Autowired
    WebPushSender(PushProperties properties) {
        this(RestClient.builder().requestFactory(timeouts()), properties, Clock.systemUTC());
    }

    /** With a builder and a clock of our own: tests bind a fake push service to it. */
    WebPushSender(RestClient.Builder builder, PushProperties properties, Clock clock) {
        this.http = builder.build();
        this.policy = new PushEndpointPolicy(properties.allowedHosts());
        this.vapid = properties.enabled() ? Optional.of(Vapid.of(properties)) : Optional.empty();
        this.ttl = properties.ttl();
        this.clock = clock;
    }

    private static SimpleClientHttpRequestFactory timeouts() {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(5));
        factory.setReadTimeout(Duration.ofSeconds(10));
        return factory;
    }

    boolean enabled() {
        return vapid.isPresent();
    }

    /** The key the browser subscribes with; empty when pushes are off. */
    Optional<String> publicKey() {
        return vapid.map(Vapid::publicKey);
    }

    Outcome send(PushSubscription subscription, byte[] payload) {
        if (vapid.isEmpty()) {
            return Outcome.FAILED;
        }
        try {
            URI endpoint = policy.check(subscription.getEndpoint());
            byte[] body = WebPushCrypto.encrypt(payload, WebPushCrypto.base64Url(subscription.getP256dh()),
                    WebPushCrypto.base64Url(subscription.getAuth()));
            int status = http.post()
                    .uri(endpoint)
                    .header("Authorization", vapid.get().authorization(endpoint, clock.instant()))
                    .header("TTL", Long.toString(ttl.toSeconds()))
                    .header("Content-Encoding", "aes128gcm")
                    .header("Urgency", "normal")
                    .contentType(MediaType.APPLICATION_OCTET_STREAM)
                    .body(body)
                    .exchange((request, response) -> response.getStatusCode().value());
            return outcome(status, endpoint);
        } catch (IllegalArgumentException | RestClientException e) {
            log.warn("Push to {} failed: {}", hostOf(subscription), e.getMessage());
            return Outcome.FAILED;
        }
    }

    private static Outcome outcome(int status, URI endpoint) {
        if (status >= 200 && status < 300) {
            return Outcome.DELIVERED;
        }
        if (status == 404 || status == 410) {
            return Outcome.GONE;
        }
        // 400/403: bad VAPID or keys; 413: too big; 429 and 5xx: the service is busy. Never the
        // full endpoint in the logs: it is the address of a player's device.
        log.warn("Push service {} answered {}", endpoint.getHost(), status);
        return Outcome.FAILED;
    }

    private static String hostOf(PushSubscription subscription) {
        try {
            return URI.create(subscription.getEndpoint()).getHost();
        } catch (IllegalArgumentException e) {
            return "?";
        }
    }
}
