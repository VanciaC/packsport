package com.packsport.notification.internal.service;

import org.junit.jupiter.api.Test;

import javax.crypto.Cipher;
import javax.crypto.KeyAgreement;
import javax.crypto.Mac;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.KeyPair;
import java.security.interfaces.ECPublicKey;
import java.util.Arrays;
import java.util.Base64;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatIllegalArgumentException;

/** The encryption of a push (RFC 8291), checked against the RFC's own example (Appendix A). */
class WebPushCryptoTest {

    private static final String PLAINTEXT = "When I grow up, I want to be a watermelon";
    private static final String AS_PUBLIC =
            "BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8";
    private static final String AS_PRIVATE = "yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw";
    private static final String UA_PUBLIC =
            "BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4";
    private static final String UA_PRIVATE = "q1dXpw3UpT5VOmu_cf_v6ih07Aems3njxI-JWgLcM94";
    private static final String SALT = "DGv6ra1nlYgDCS1FRnbzlw";
    private static final String AUTH_SECRET = "BTBZMqHH6r4Tts7J_aSIgg";
    /** Section 5 of the RFC: the header (salt, 4096, key) then the ciphertext. */
    private static final String EXPECTED = "DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27ml"
            + "mlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXL"
            + "WyouBWLVWGNWQexSgSxsj_Qulcy4a-fN";

    private static final Base64.Encoder ENCODER = Base64.getUrlEncoder().withoutPadding();

    @Test
    void givesTheResultOfTheRfcExample() {
        KeyPair server = new KeyPair(WebPushCrypto.publicKey(b64(AS_PUBLIC)), WebPushCrypto.privateKey(b64(AS_PRIVATE)));

        byte[] body = WebPushCrypto.encrypt(PLAINTEXT.getBytes(StandardCharsets.UTF_8), b64(UA_PUBLIC),
                b64(AUTH_SECRET), server, b64(SALT));

        assertThat(ENCODER.encodeToString(body)).isEqualTo(EXPECTED);
    }

    @Test
    void theBrowserReadsWhatAFreshKeyAndSaltEncrypted() throws Exception {
        byte[] body = WebPushCrypto.encrypt("{\"title\":\"Salut\"}".getBytes(StandardCharsets.UTF_8),
                b64(UA_PUBLIC), b64(AUTH_SECRET));

        assertThat(new String(decryptAsBrowser(body), StandardCharsets.UTF_8)).isEqualTo("{\"title\":\"Salut\"}");
        // A fresh key pair and salt each time: the same message never looks the same twice.
        byte[] again = WebPushCrypto.encrypt("{\"title\":\"Salut\"}".getBytes(StandardCharsets.UTF_8),
                b64(UA_PUBLIC), b64(AUTH_SECRET));
        assertThat(again).isNotEqualTo(body);
    }

    @Test
    void writesAndReadsTheUncompressedForm() {
        ECPublicKey key = WebPushCrypto.publicKey(b64(UA_PUBLIC));

        assertThat(ENCODER.encodeToString(WebPushCrypto.uncompressed(key))).isEqualTo(UA_PUBLIC);
    }

    @Test
    void refusesAKeyThatIsNotAPointOfTheCurve() {
        byte[] offCurve = b64(UA_PUBLIC);
        offCurve[64] ^= 1;

        assertThatIllegalArgumentException().isThrownBy(() -> WebPushCrypto.publicKey(offCurve));
        assertThatIllegalArgumentException().isThrownBy(() -> WebPushCrypto.publicKey(new byte[33]));
    }

    @Test
    void refusesAMessageTooBigForOnePush() {
        byte[] tooBig = new byte[WebPushCrypto.MAX_PLAINTEXT + 1];

        assertThatIllegalArgumentException()
                .isThrownBy(() -> WebPushCrypto.encrypt(tooBig, b64(UA_PUBLIC), b64(AUTH_SECRET)));
        assertThat(WebPushCrypto.encrypt(new byte[WebPushCrypto.MAX_PLAINTEXT], b64(UA_PUBLIC), b64(AUTH_SECRET)))
                .hasSize(4096);
    }

    /** What the browser does with the body, from its own private key (RFC 8291 §3.4, reversed). */
    private static byte[] decryptAsBrowser(byte[] body) throws Exception {
        ByteBuffer buffer = ByteBuffer.wrap(body);
        byte[] salt = new byte[16];
        buffer.get(salt);
        buffer.getInt();
        byte[] asPublic = new byte[buffer.get()];
        buffer.get(asPublic);
        byte[] ciphertext = new byte[buffer.remaining()];
        buffer.get(ciphertext);

        KeyAgreement agreement = KeyAgreement.getInstance("ECDH");
        agreement.init(WebPushCrypto.privateKey(b64(UA_PRIVATE)));
        agreement.doPhase(WebPushCrypto.publicKey(asPublic), true);
        byte[] prkKey = hmac(b64(AUTH_SECRET), agreement.generateSecret());
        byte[] keyInfo = ByteBuffer.allocate(14 + 65 + 65 + 1)
                .put("WebPush: info\0".getBytes(StandardCharsets.US_ASCII)).put(b64(UA_PUBLIC)).put(asPublic)
                .put((byte) 1).array();
        byte[] prk = hmac(salt, hmac(prkKey, keyInfo));
        byte[] cek = Arrays.copyOf(hmac(prk, "Content-Encoding: aes128gcm\0\1".getBytes(StandardCharsets.US_ASCII)), 16);
        byte[] nonce = Arrays.copyOf(hmac(prk, "Content-Encoding: nonce\0\1".getBytes(StandardCharsets.US_ASCII)), 12);

        Cipher aes = Cipher.getInstance("AES/GCM/NoPadding");
        aes.init(Cipher.DECRYPT_MODE, new SecretKeySpec(cek, "AES"), new GCMParameterSpec(128, nonce));
        byte[] padded = aes.doFinal(ciphertext);
        assertThat(padded[padded.length - 1]).isEqualTo((byte) 2);
        return Arrays.copyOf(padded, padded.length - 1);
    }

    private static byte[] hmac(byte[] key, byte[] data) throws Exception {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(key, "HmacSHA256"));
        return mac.doFinal(data);
    }

    private static byte[] b64(String value) {
        return Base64.getUrlDecoder().decode(value);
    }
}
