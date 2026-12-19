package com.packsport.notification.internal.service;

import com.packsport.notification.internal.model.PushCategory;
import com.packsport.notification.internal.model.PushSubscription;
import com.packsport.notification.internal.repository.PushPreferencesRepository;
import com.packsport.notification.internal.repository.PushSubscriptionRepository;
import org.springframework.stereotype.Service;
import tools.jackson.databind.json.JsonMapper;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

/**
 * Sends a push to every device of a player (#380), if they want that category.
 *
 * <p>
 * Deliberately without a transaction around the sending: a push service can take seconds to
 * answer, and a database connection must not wait that long. The devices are read first, then the
 * pushes leave, then the outcomes are written in one go. From #382, listeners call it after the
 * action that caused the push is committed, on another thread: a push service that is down never
 * fails or slows that action.
 */
@Service
public class PushDispatcher {

    private static final JsonMapper JSON = JsonMapper.builder().build();

    private final PushSubscriptionRepository subscriptions;
    private final PushPreferencesRepository preferences;
    private final WebPushSender sender;

    PushDispatcher(PushSubscriptionRepository subscriptions, PushPreferencesRepository preferences,
            WebPushSender sender) {
        this.subscriptions = subscriptions;
        this.preferences = preferences;
        this.sender = sender;
    }

    /** @return how many devices took the push: 0 if the player turned the category off */
    public int send(UUID playerId, PushCategory category, PushMessage message) {
        boolean wanted = preferences.findById(playerId).map(p -> p.wants(category)).orElse(true);
        return wanted ? deliver(playerId, message) : 0;
    }

    /** A push to check the devices work, whatever the categories ("Envoyer un test"). */
    public int sendTest(UUID playerId) {
        return deliver(playerId, new PushMessage("PackSport", "Les notifications marchent sur cet appareil.",
                "/settings"));
    }

    public boolean enabled() {
        return sender.enabled();
    }

    private int deliver(UUID playerId, PushMessage message) {
        if (!sender.enabled()) {
            return 0;
        }
        byte[] payload = JSON.writeValueAsBytes(message);
        List<UUID> reached = new ArrayList<>();
        List<UUID> gone = new ArrayList<>();
        for (PushSubscription device : subscriptions.findByPlayerIdOrderByLastUsedAtDesc(playerId)) {
            switch (sender.send(device, payload)) {
                case DELIVERED -> reached.add(device.getId());
                case GONE -> gone.add(device.getId());
                case FAILED -> {
                }
            }
        }
        if (!gone.isEmpty()) {
            subscriptions.deleteAllById(gone);
        }
        if (!reached.isEmpty()) {
            subscriptions.markUsed(reached, Instant.now());
        }
        return reached.size();
    }
}
