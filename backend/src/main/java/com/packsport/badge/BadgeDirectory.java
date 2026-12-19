package com.packsport.badge;

import com.packsport.badge.internal.service.BadgeService;
import com.packsport.badge.internal.service.BadgeView;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

/** What other modules read of the badges (#300), without the entities or the rules. */
@Component
public class BadgeDirectory {

    private final BadgeService badges;

    BadgeDirectory(BadgeService badges) {
        this.badges = badges;
    }

    /**
     * The badges a player unlocked in a sport, from what is stored: reading their badges
     * ({@code GET /api/me/badges}) is what brings them up to date with their matches.
     */
    public List<UnlockedBadge> unlocked(UUID playerId, String sportCode) {
        return badges.unlocked(playerId, sportCode);
    }

    /** The same for several players, read together (#331); a player without a badge is left out. */
    public Map<UUID, List<UnlockedBadge>> unlocked(Collection<UUID> playerIds, String sportCode) {
        return badges.unlocked(playerIds, sportCode);
    }

    /** The name of a badge of the catalogue, e.g. "Premier but"; empty for an unknown code. */
    public Optional<String> titleOf(String badgeCode) {
        return badges.titleOf(badgeCode);
    }

    /**
     * #382: brings the player's badges up to date with their matches, as reading them does, and
     * gives those unlocked or levelled up since the player last looked; empty for an unknown player.
     */
    public List<NewBadge> unseen(UUID playerId, String sportCode, Instant now) {
        return badges.badgesOf(playerId, sportCode, now).orElse(List.of()).stream()
                .filter(BadgeView::isNew)
                .map(badge -> new NewBadge(badge.rule().code(), badge.level(), badge.rule().title(),
                        badge.rule().tier(badge.level()).map(Enum::name).orElse(null)))
                .toList();
    }

    /**
     * @param title the badge's name, e.g. "Premier but"
     * @param tier  BRONZE to LEGEND, or MYTHIC; null for a badge with a single level
     */
    public record NewBadge(String code, int level, String title, String tier) {
    }

    /**
     * @param family PROGRESSION, REGULARITY, PERFORMANCE, RECOGNITION, COLLECTIVE or SECRET
     * @param tier   BRONZE to LEGEND, or MYTHIC for a feat; null for a badge with a single level
     */
    public record UnlockedBadge(String code, String family, String tier) {
    }
}
