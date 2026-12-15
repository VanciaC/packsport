package com.packsport.badge.internal.web;

import com.packsport.account.CurrentPlayer;
import com.packsport.badge.internal.service.BadgeService;
import com.packsport.badge.internal.service.BadgeView;
import com.packsport.badge.internal.service.UnlockWords;
import com.packsport.badge.internal.service.rule.BadgeRule;
import com.packsport.sport.UnknownSportException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

/**
 * US-35 (#56): the badges. Yours, the whole catalogue with where you stand ("23 / 25"), the
 * secret ones hidden until unlocked; another player's, only what they unlocked, on their profile.
 */
@RestController
class BadgeController {

    /** What a locked secret badge says of itself. */
    static final String SECRET_TITLE = "Badge secret";
    static final String SECRET_GOAL = "Il se découvre en le débloquant.";

    private final BadgeService badges;

    BadgeController(BadgeService badges) {
        this.badges = badges;
    }

    /**
     * @param family    PROGRESSION, REGULARITY, PERFORMANCE, RECOGNITION, COLLECTIVE or SECRET
     * @param level     the level reached, 0 while locked
     * @param levels    how many levels it has: 1, or 6 from bronze to legend
     * @param tier      BRONZE, SILVER, GOLD, PLATINUM, DIAMOND or LEGEND for the level reached,
     *                  MYTHIC for a feat (#316), reached or not; null for another badge with one
     *                  level, or while locked
     * @param unit      how measure and next count: COUNT, GAIN (tenths of a point the rating rose)
     *                  or RATING (a rating in tenths)
     * @param goal      what the next level takes, or the top one's once reached ("Jouer 25 matchs")
     * @param measure   where you stand, in the unit of the thresholds; null on another's profile
     * @param next      the next threshold; null at the top level, or on another's profile
     * @param atout     the code of the atout it unlocks for the card (US-56), or null
     * @param isNew     unlocked since you last looked ("Nouveau badge !"); false on another's profile
     * @param reason    why you have it, the level reached ("Tu as marqué 100 buts.", #315); null while
     *                  locked, or on another's profile
     * @param share     how rare it is (#316): the percentage of players at this level or above, or who
     *                  have the badge at all while locked; null with too few players, or for a secret
     *                  badge still hidden
     * @param comment   the app's comment on that badge at that level; null like {@code reason}
     */
    record BadgeResponse(String code, String title, String family, int level, int levels, String tier,
            String unit, String goal, Integer measure, Integer next, boolean secret, String atout,
            Instant unlockedAt, boolean isNew, String reason, String comment, Double share) {

        static BadgeResponse mine(BadgeView view) {
            BadgeRule rule = view.rule();
            boolean hidden = rule.secret() && !view.unlocked();
            Integer next = view.next();
            int shownThreshold = next != null ? next : rule.thresholds().getLast();
            return new BadgeResponse(hidden ? null : rule.code(), hidden ? SECRET_TITLE : rule.title(),
                    rule.family().name(), view.level(), rule.thresholds().size(), tier(view), rule.unit().name(),
                    hidden ? SECRET_GOAL : rule.goal(shownThreshold), hidden ? null : view.measure(),
                    hidden ? null : next, rule.secret(), hidden ? null : rule.atout(), view.unlockedAt(),
                    view.isNew(),
                    view.unlocked() ? UnlockWords.reason(rule, view.level()) : null,
                    view.unlocked() ? UnlockWords.comment(rule, view.level()) : null,
                    hidden ? null : view.share());
        }

        static BadgeResponse theirs(BadgeView view) {
            BadgeRule rule = view.rule();
            int threshold = rule.thresholds().get(view.level() - 1);
            return new BadgeResponse(rule.code(), rule.title(), rule.family().name(), view.level(),
                    rule.thresholds().size(), tier(view), rule.unit().name(), rule.goal(threshold), null, null,
                    rule.secret(), rule.atout(), view.unlockedAt(), false, null, null, view.share());
        }

        private static String tier(BadgeView view) {
            // A feat says it is one before it is reached: the player knows what they are after.
            return view.rule().tier(view.rule().mythic() ? 1 : view.level()).map(Enum::name).orElse(null);
        }
    }

    @GetMapping("/api/me/badges")
    ResponseEntity<List<BadgeResponse>> mine(@CurrentPlayer UUID playerId, @RequestParam String sportCode) {
        return ResponseEntity.of(badges.badgesOf(playerId, sportCode, Instant.now())
                .map(views -> views.stream().map(BadgeResponse::mine).toList()));
    }

    /** You looked at your badges: the new ones are no longer news. */
    @PutMapping("/api/me/badges/seen")
    ResponseEntity<Void> seen(@CurrentPlayer UUID playerId, @RequestParam String sportCode) {
        badges.markSeen(playerId, sportCode, Instant.now());
        return ResponseEntity.noContent().build();
    }

    /**
     * A player's showcase, as their profile shows it: the badges they unlocked, without a token.
     * 404 for an unknown id or a guest, as for their card.
     */
    @GetMapping("/api/public/players/{playerId}/badges")
    ResponseEntity<List<BadgeResponse>> theirs(@PathVariable UUID playerId, @RequestParam String sportCode) {
        return ResponseEntity.of(badges.showcaseOf(playerId, sportCode, Instant.now())
                .map(views -> views.stream().map(BadgeResponse::theirs).toList()));
    }

    @ExceptionHandler(UnknownSportException.class)
    ProblemDetail handleUnknownSport(UnknownSportException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, ex.getMessage());
    }
}
