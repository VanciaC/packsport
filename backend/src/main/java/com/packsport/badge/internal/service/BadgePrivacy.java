package com.packsport.badge.internal.service;

import com.packsport.badge.internal.repository.PlayerBadgeRepository;
import com.packsport.player.PersonalDataSection;
import com.packsport.player.PlayerDeleting;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.UUID;

/** US-06 for the badges: they go with the account, and are part of the export. */
@Component
class BadgePrivacy implements PersonalDataSection {

    private final PlayerBadgeRepository badges;

    BadgePrivacy(PlayerBadgeRepository badges) {
        this.badges = badges;
    }

    @EventListener
    @Transactional
    public void onPlayerDeleting(PlayerDeleting event) {
        badges.deleteAll(badges.findByPlayerId(event.playerId()));
    }

    @Override
    public String name() {
        return "badges";
    }

    @Override
    public int order() {
        return 70;
    }

    @Override
    public Object export(UUID playerId) {
        return badges.findByPlayerId(playerId).stream()
                .map(badge -> new ExportedBadge(badge.getSportCode(), badge.getCode(), badge.getLevel(),
                        badge.getUnlockedAt()))
                .toList();
    }

    record ExportedBadge(String sportCode, String code, int level, Instant unlockedAt) {
    }
}
