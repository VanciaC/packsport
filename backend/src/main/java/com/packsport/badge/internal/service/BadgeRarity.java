package com.packsport.badge.internal.service;

import com.packsport.badge.internal.repository.PlayerBadgeRepository;
import com.packsport.badge.internal.repository.PlayerBadgeRepository.LevelCount;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * How rare a badge is (#316): the share of the players who have badges in the sport that reached a
 * level of it, or a higher one. It reads what is stored, so a player counts with the badges they
 * had when someone last looked at them.
 */
@Component
class BadgeRarity {

    /** Below this many players a share says nothing ("50 %" of two players). */
    static final int MIN_PLAYERS = 20;

    private final PlayerBadgeRepository badges;

    BadgeRarity(PlayerBadgeRepository badges) {
        this.badges = badges;
    }

    Shares in(String sportCode) {
        return new Shares(badges.countPlayers(sportCode), badges.countByLevel(sportCode));
    }

    /** The counts of one sport, read once for the whole catalogue. */
    record Shares(long players, List<LevelCount> counts) {

        /**
         * The percentage of players at this level or above, with one decimal, never rounded down to
         * 0 for a badge someone has; null while too few players have badges.
         */
        Double of(String code, int level) {
            if (players < MIN_PLAYERS) {
                return null;
            }
            long owners = counts.stream()
                    .filter(count -> count.code().equals(code) && count.level() >= level)
                    .mapToLong(LevelCount::players)
                    .sum();
            if (owners == 0) {
                return 0.0;
            }
            return Math.max(0.1, Math.round(1000.0 * owners / players) / 10.0);
        }
    }
}
