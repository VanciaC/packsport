package com.packsport.notification.internal.service;

import com.packsport.notification.internal.config.PushProperties;

import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.Signature;
import java.security.interfaces.ECPrivateKey;
import java.security.interfaces.ECPublicKey;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;

/**
 * VAPID (RFC 8292): the server signs each push with its own key, so the push service knows the
 * pushes of a subscription all come from us, and only from us. The browser got our public key
 * when it subscribed; the push service checks the signature against it.
 *
 * <p>
 * The signature is a short JWT signed with ES256, like the access tokens of the API but with an
 * elliptic-curve key instead of a shared secret.
 */
final class Vapid {

    /** At most 24 h for the push services; 12 h leaves room for a clock that is off. */
    private static final Duration VALIDITY = Duration.ofHours(12);
    private static final Base64.Encoder BASE64URL = Base64.getUrlEncoder().withoutPadding();
    private static final String HEADER = BASE64URL.encodeToString(
            "{\"typ\":\"JWT\",\"alg\":\"ES256\"}".getBytes(StandardCharsets.UTF_8));

    private final String publicKey;
    private final ECPrivateKey privateKey;
    private final String subject;

    /**
     * @throws IllegalArgumentException if a key cannot be read or the two keys are not a pair: better
     *                                  fail at startup than have every push refused
     */
    Vapid(String publicKey, String privateKey, String subject) {
        ECPublicKey pub = WebPushCrypto.publicKey(WebPushCrypto.base64Url(publicKey));
        this.publicKey = BASE64URL.encodeToString(WebPushCrypto.uncompressed(pub));
        this.privateKey = WebPushCrypto.privateKey(WebPushCrypto.base64Url(privateKey));
        this.subject = subject;
        if (!matches(pub)) {
            throw new IllegalArgumentException("The VAPID public key does not match the private key");
        }
    }

    static Vapid of(PushProperties properties) {
        return new Vapid(properties.vapidPublicKey(), properties.vapidPrivateKey(), properties.subject());
    }

    /** base64url, as the browser's {@code applicationServerKey} expects it. */
    String publicKey() {
        return publicKey;
    }

    /** The {@code Authorization} header of a push to {@code endpoint}. */
    String authorization(URI endpoint, Instant now) {
        String audience = endpoint.getScheme() + "://" + endpoint.getRawAuthority();
        String claims = BASE64URL.encodeToString(("{\"aud\":\"" + audience + "\",\"exp\":"
                + now.plus(VALIDITY).getEpochSecond() + ",\"sub\":\"" + subject + "\"}")
                .getBytes(StandardCharsets.UTF_8));
        String signingInput = HEADER + "." + claims;
        return "vapid t=" + signingInput + "." + BASE64URL.encodeToString(sign(signingInput)) + ", k=" + publicKey;
    }

    private byte[] sign(String input) {
        try {
            // A JWT wants the raw r || s form (64 bytes), not the DER the JDK gives by default.
            Signature signature = Signature.getInstance("SHA256withECDSAinP1363Format");
            signature.initSign(privateKey);
            signature.update(input.getBytes(StandardCharsets.US_ASCII));
            return signature.sign();
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException("VAPID signature failed", e);
        }
    }

    private boolean matches(ECPublicKey pub) {
        String probe = "packsport";
        try {
            Signature verifier = Signature.getInstance("SHA256withECDSAinP1363Format");
            verifier.initVerify(pub);
            verifier.update(probe.getBytes(StandardCharsets.US_ASCII));
            return verifier.verify(sign(probe));
        } catch (GeneralSecurityException e) {
            return false;
        }
    }
}
