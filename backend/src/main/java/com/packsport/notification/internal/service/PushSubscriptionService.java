package com.packsport.notification.internal.service;

import com.packsport.notification.internal.config.PushProperties;
import com.packsport.notification.internal.model.PushCategory;
import com.packsport.notification.internal.model.PushPreferences;
import com.packsport.notification.internal.model.PushSubscription;
import com.packsport.notification.internal.repository.PushDigestLog;
import com.packsport.notification.internal.repository.PushPreferencesRepository;
import com.packsport.notification.internal.repository.PushSubscriptionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

/** The devices a player receives pushes on, and the categories they want (#380). */
@Service
@Transactional
public class PushSubscriptionService {

    private final PushSubscriptionRepository subscriptions;
    private final PushPreferencesRepository preferences;
    private final WebPushSender sender;
    private final PushEndpointPolicy policy;
    private final int maxDevices;
    private final PushDigestLog digest;

    PushSubscriptionService(PushSubscriptionRepository subscriptions, PushPreferencesRepository preferences,
            WebPushSender sender, PushProperties properties, PushDigestLog digest) {
        this.digest = digest;
        this.subscriptions = subscriptions;
        this.preferences = preferences;
        this.sender = sender;
        this.policy = new PushEndpointPolicy(properties.allowedHosts());
        this.maxDevices = properties.maxDevices();
    }

    /** The key the app subscribes the browser with; empty when the server sends no push. */
    @Transactional(readOnly = true)
    public Optional<String> publicKey() {
        return sender.publicKey();
    }

    /**
     * Registers the current device of the player, or refreshes it: the same browser keeps one row,
     * moved to whoever is logged in now. Past {@code maxDevices}, the least used one is forgotten.
     *
     * @throws IllegalArgumentException if the endpoint is not a known push service or a key is not
     *                                  valid (the browser's public key must be a P-256 point, the auth
     *                                  secret 16 bytes)
     */
    public void register(UUID playerId, String endpoint, String p256dh, String auth, String userAgent) {
        policy.check(endpoint);
        WebPushCrypto.publicKey(decode(p256dh, "p256dh"));
        if (decode(auth, "auth").length != 16) {
            throw new IllegalArgumentException("The auth secret is 16 bytes");
        }
        String agent = userAgent == null ? null : userAgent.substring(0, Math.min(userAgent.length(), 300));
        Instant now = Instant.now();
        subscriptions.findByEndpoint(endpoint.strip()).ifPresentOrElse(
                existing -> existing.renew(playerId, p256dh.strip(), auth.strip(), agent, now),
                () -> subscriptions.save(new PushSubscription(playerId, endpoint.strip(), p256dh.strip(),
                        auth.strip(), agent, now)));
        subscriptions.flush();

        List<PushSubscription> devices = subscriptions.findByPlayerIdOrderByLastUsedAtDesc(playerId);
        if (devices.size() > maxDevices) {
            subscriptions.deleteAll(devices.subList(maxDevices, devices.size()));
        }
    }

    /**
     * Forgets the device (pushes turned off, or logout). Nothing happens if it is not the player's:
     * a player cannot unsubscribe somebody else.
     */
    public void unregister(UUID playerId, String endpoint) {
        subscriptions.findByEndpoint(endpoint.strip())
                .filter(subscription -> subscription.getPlayerId().equals(playerId))
                .ifPresent(subscriptions::delete);
    }

    @Transactional(readOnly = true)
    public List<PushSubscription> devices(UUID playerId) {
        return subscriptions.findByPlayerIdOrderByLastUsedAtDesc(playerId);
    }

    @Transactional(readOnly = true)
    public Map<PushCategory, Boolean> preferences(UUID playerId) {
        return preferences.findById(playerId).orElseGet(() -> PushPreferences.allOn(playerId)).asMap();
    }

    /** Changes the categories given; the others stay as they were. */
    public Map<PushCategory, Boolean> updatePreferences(UUID playerId, Map<PushCategory, Boolean> changes) {
        PushPreferences current = preferences.findById(playerId)
                .orElseGet(() -> preferences.save(PushPreferences.allOn(playerId)));
        changes.forEach((category, on) -> {
            if (on != null) {
                current.set(category, on);
            }
        });
        return current.asMap();
    }

    /** US-06: the account is deleted, its devices and choices go with it. */
    public void forget(UUID playerId) {
        subscriptions.deleteAll(subscriptions.findByPlayerIdOrderByLastUsedAtDesc(playerId));
        preferences.deleteById(playerId);
        digest.forget(playerId);
    }

    private static byte[] decode(String value, String name) {
        try {
            return WebPushCrypto.base64Url(value);
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException("The " + name + " key is not base64url");
        }
    }
}
