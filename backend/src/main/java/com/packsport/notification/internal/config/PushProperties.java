package com.packsport.notification.internal.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.time.Duration;
import java.util.List;

/**
 * Settings under {@code packsport.push} in application.yml (#380).
 *
 * @param vapidPublicKey  the server's public key, base64url (65 bytes, uncompressed P-256 point): the
 *                        app gives it to the browser when it subscribes. Blank: pushes are off
 * @param vapidPrivateKey the matching private key, base64url (32 bytes). Blank: pushes are off
 * @param subject         who the push services can contact about our pushes, {@code mailto:} or https URL
 * @param allowedHosts    the push services the API agrees to call; {@code *.} matches any sub-domain.
 *                        The endpoint comes from the browser, so without this list a player could
 *                        make the server call any URL (server-side request forgery)
 * @param ttl             how long a push service keeps a push for a device that is offline
 * @param maxDevices      devices kept per player; registering one more forgets the least used
 */
@ConfigurationProperties("packsport.push")
public record PushProperties(
        String vapidPublicKey,
        String vapidPrivateKey,
        String subject,
        List<String> allowedHosts,
        Duration ttl,
        int maxDevices) {

    /** Both keys set: pushes are sent. Locally and in tests they are not, unless configured. */
    public boolean enabled() {
        return vapidPublicKey != null && !vapidPublicKey.isBlank()
                && vapidPrivateKey != null && !vapidPrivateKey.isBlank();
    }
}
