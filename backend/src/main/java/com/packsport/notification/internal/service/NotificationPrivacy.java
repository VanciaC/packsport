package com.packsport.notification.internal.service;

import com.packsport.notification.internal.model.PushCategory;
import com.packsport.notification.internal.repository.NewsDoneLog;
import com.packsport.player.PersonalDataSection;
import com.packsport.player.PlayerDeleting;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * US-06 for pushes: the devices and push choices in the export (never the keys nor the endpoint,
 * which are secrets of the browser), and nothing left once the account is deleted.
 */
@Component
class NotificationPrivacy implements PersonalDataSection {

    private final PushSubscriptionService pushes;
    private final NewsDoneLog newsDone;

    NotificationPrivacy(PushSubscriptionService pushes, NewsDoneLog newsDone) {
        this.pushes = pushes;
        this.newsDone = newsDone;
    }

    @EventListener
    @Transactional
    public void onPlayerDeleting(PlayerDeleting event) {
        pushes.forget(event.playerId());
        // #394: the news rows marked done.
        newsDone.forget(event.playerId());
    }

    @Override
    public String name() {
        return "pushNotifications";
    }

    @Override
    public int order() {
        return 90;
    }

    @Override
    @Transactional(readOnly = true)
    public Object export(UUID playerId) {
        return new PushData(
                pushes.devices(playerId).stream()
                        .map(device -> new DeviceData(device.getUserAgent(), device.getCreatedAt(),
                                device.getLastUsedAt()))
                        .toList(),
                pushes.preferences(playerId));
    }

    record PushData(List<DeviceData> devices, Map<PushCategory, Boolean> categories) {
    }

    record DeviceData(String userAgent, Instant registeredAt, Instant lastUsedAt) {
    }
}
