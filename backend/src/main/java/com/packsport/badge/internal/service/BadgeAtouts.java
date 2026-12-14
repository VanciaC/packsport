package com.packsport.badge.internal.service;

import com.packsport.player.UnlockedAtouts;
import org.springframework.stereotype.Component;

import java.util.Set;
import java.util.UUID;

/** US-56: the player module asks which atouts a player's badges unlocked. */
@Component
class BadgeAtouts implements UnlockedAtouts {

    private final BadgeService badges;

    BadgeAtouts(BadgeService badges) {
        this.badges = badges;
    }

    @Override
    public Set<String> of(UUID playerId, String sportCode) {
        return Set.copyOf(badges.unlockedAtouts(playerId, sportCode));
    }
}
