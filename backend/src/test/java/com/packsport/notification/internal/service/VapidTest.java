package com.packsport.notification.internal.service;

import org.junit.jupiter.api.Test;

import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.security.KeyPair;
import java.security.Signature;
import java.security.interfaces.ECPrivateKey;
import java.security.interfaces.ECPublicKey;
import java.time.Instant;
import java.util.Base64;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatIllegalArgumentException;

/** The server's signature on each push (VAPID, RFC 8292). */
class VapidTest {

    static final KeyPair KEYS = WebPushCrypto.newKeyPair();
    static final String PUBLIC_KEY = publicKeyOf(KEYS);
    static final String PRIVATE_KEY = privateKeyOf(KEYS);

    @Test
    void signsAShortJwtForTheOriginOfThePushService() throws Exception {
        Vapid vapid = new Vapid(PUBLIC_KEY, PRIVATE_KEY, "mailto:contact@packsport.app");
        Instant now = Instant.parse("2026-12-19T10:00:00Z");

        String header = vapid.authorization(URI.create("https://fcm.googleapis.com/fcm/send/abc:def"), now);

        assertThat(header).startsWith("vapid t=").endsWith(", k=" + PUBLIC_KEY);
        String jwt = header.substring("vapid t=".length(), header.indexOf(", k="));
        String[] parts = jwt.split("\\.");
        assertThat(decode(parts[0])).isEqualTo("{\"typ\":\"JWT\",\"alg\":\"ES256\"}");
        assertThat(decode(parts[1])).isEqualTo("{\"aud\":\"https://fcm.googleapis.com\",\"exp\":"
                + now.plusSeconds(12 * 3600).getEpochSecond() + ",\"sub\":\"mailto:contact@packsport.app\"}");

        Signature verifier = Signature.getInstance("SHA256withECDSAinP1363Format");
        verifier.initVerify(KEYS.getPublic());
        verifier.update((parts[0] + "." + parts[1]).getBytes(StandardCharsets.US_ASCII));
        assertThat(verifier.verify(Base64.getUrlDecoder().decode(parts[2]))).isTrue();
    }

    @Test
    void refusesKeysThatAreNotAPair() {
        String otherPrivate = privateKeyOf(WebPushCrypto.newKeyPair());

        assertThatIllegalArgumentException().isThrownBy(() -> new Vapid(PUBLIC_KEY, otherPrivate, "mailto:a@b.c"))
                .withMessageContaining("does not match");
    }

    static String publicKeyOf(KeyPair keys) {
        return Base64.getUrlEncoder().withoutPadding()
                .encodeToString(WebPushCrypto.uncompressed((ECPublicKey) keys.getPublic()));
    }

    static String privateKeyOf(KeyPair keys) {
        byte[] s = ((ECPrivateKey) keys.getPrivate()).getS().toByteArray();
        byte[] fixed = new byte[32];
        int length = Math.min(s.length, 32);
        System.arraycopy(s, s.length - length, fixed, 32 - length, length);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(fixed);
    }

    private static String decode(String part) {
        return new String(Base64.getUrlDecoder().decode(part), StandardCharsets.UTF_8);
    }

    @Test
    void theHelpersGiveTheSizesBrowsersExpect() {
        assertThat(Base64.getUrlDecoder().decode(PUBLIC_KEY)).hasSize(65);
        assertThat(Base64.getUrlDecoder().decode(PRIVATE_KEY)).hasSize(32);
    }
}
