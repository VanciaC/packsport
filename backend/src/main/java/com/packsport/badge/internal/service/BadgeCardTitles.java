package com.packsport.badge.internal.service;

import com.packsport.player.BadgeTitles;
import org.springframework.stereotype.Component;

import java.util.Map;
import java.util.Optional;
import java.util.UUID;

/** #307: the player and rating modules ask for a badge shown as the title of a card. */
@Component
class BadgeCardTitles implements BadgeTitles {

    private final BadgeService badges;

    BadgeCardTitles(BadgeService badges) {
        this.badges = badges;
    }

    @Override
    public Optional<BadgeTitle> of(UUID playerId, String sportCode, String badgeCode) {
        return badges.title(playerId, sportCode, badgeCode);
    }

    @Override
    public Map<UUID, BadgeTitle> ofPlayers(Map<UUID, String> badgeCodes, String sportCode) {
        return badges.titles(badgeCodes, sportCode);
    }
}
