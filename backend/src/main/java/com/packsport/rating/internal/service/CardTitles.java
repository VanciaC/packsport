package com.packsport.rating.internal.service;

import com.packsport.player.BadgeTitles;
import com.packsport.player.BadgeTitles.BadgeTitle;
import com.packsport.player.PlayerProfile;
import com.packsport.sport.SportConfig;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.stereotype.Component;

import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

/**
 * The title a card shows under the name: an atout of the sport, or a badge the player unlocked with
 * its tier (#307).
 */
@Component
class CardTitles {

    /**
     * Looked up when a card is drawn, not at startup: the badge module that implements it reads
     * ratings through this module.
     */
    private final ObjectProvider<BadgeTitles> badges;

    CardTitles(ObjectProvider<BadgeTitles> badges) {
        this.badges = badges;
    }

    /** Empty without a title, or if the sport no longer offers it. */
    Optional<BadgeTitle> of(SportConfig sport, PlayerProfile player) {
        return Optional.ofNullable(of(sport, List.of(player)).get(player.id()));
    }

    /** The titles of several players, read together (#331); a player without one is left out. */
    Map<UUID, BadgeTitle> of(SportConfig sport, Collection<PlayerProfile> players) {
        // An atout a badge unlocks has that badge's code: the card shows its crest too (#317).
        Map<UUID, String> wanted = new HashMap<>();
        for (PlayerProfile player : players) {
            String atout = player.cardAtout(sport.code());
            if (atout != null) {
                wanted.put(player.id(), BadgeTitles.badgeCode(atout).orElse(atout));
            }
        }
        if (wanted.isEmpty()) {
            return Map.of();
        }
        Map<UUID, BadgeTitle> found = badges.getObject().ofPlayers(wanted, sport.code());
        Map<UUID, BadgeTitle> titles = new HashMap<>();
        for (PlayerProfile player : players) {
            String atout = player.cardAtout(sport.code());
            if (atout != null) {
                title(sport, atout, found.get(player.id())).ifPresent(title -> titles.put(player.id(), title));
            }
        }
        return titles;
    }

    /** @param badge the badge of that code the player unlocked; null if none */
    private static Optional<BadgeTitle> title(SportConfig sport, String atoutCode, BadgeTitle badge) {
        if (BadgeTitles.badgeCode(atoutCode).isPresent()) {
            return Optional.ofNullable(badge);
        }
        return sport.atout(atoutCode).map(atout -> new BadgeTitle(atout.title(), null,
                badge == null ? null : badge.code(), badge == null ? null : badge.family()));
    }
}
