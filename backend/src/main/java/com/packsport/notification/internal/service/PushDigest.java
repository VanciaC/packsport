package com.packsport.notification.internal.service;

import com.packsport.badge.BadgeDirectory;
import com.packsport.badge.BadgeDirectory.NewBadge;
import com.packsport.cosmetic.CardRewardNews;
import com.packsport.cosmetic.CardRewardNews.NewReward;
import com.packsport.notification.internal.repository.PushDigestLog;
import com.packsport.notification.internal.service.NoticeMessages.Push;
import com.packsport.player.Sex;
import com.packsport.rating.RatingNews;
import com.packsport.sport.SportCatalog;
import com.packsport.sport.SportConfig;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

/**
 * The news no action announces (#382), checked for one player: rating opens and closes with the
 * clock, and the card, the badges and the card rewards change when they are read. What was
 * already pushed is noted in {@link PushDigestLog}, so each piece of news is pushed once.
 */
@Service
class PushDigest {

    /** How long before rating closes the reminder goes, if teammates are left to rate. */
    static final Duration REMINDER_BEFORE = Duration.ofHours(12);

    private final RatingNews ratings;
    private final BadgeDirectory badges;
    private final CardRewardNews rewards;
    private final SportCatalog sports;
    private final PushDigestLog log;
    private final NewsDoneService newsDone;
    private final PushDispatcher dispatcher;

    PushDigest(RatingNews ratings, BadgeDirectory badges, CardRewardNews rewards, SportCatalog sports,
            PushDigestLog log, NewsDoneService newsDone, PushDispatcher dispatcher) {
        this.ratings = ratings;
        this.badges = badges;
        this.rewards = rewards;
        this.sports = sports;
        this.log = log;
        this.newsDone = newsDone;
        this.dispatcher = dispatcher;
    }

    /** Pushes what is new for the player since the last check; the news first, then the pushes. */
    void check(UUID playerId, Instant now) {
        List<Push> pushes = new ArrayList<>(toRate(playerId, now));
        for (SportConfig sport : sports.findAllActive()) {
            pushes.addAll(card(playerId, sport.code(), now));
            pushes.addAll(badges(playerId, sport.code(), now));
            pushes.addAll(rewards(playerId, sport.code(), now));
        }
        pushes.forEach(push -> dispatcher.send(playerId, push.category(), push.message()));
    }

    /**
     * The matches whose rating just opened, as one push, and those closing within
     * {@link #REMINDER_BEFORE}, as another. A match found when already closing gets the reminder only.
     * A match the player marked done in a news panel (#394, same key) gets neither.
     */
    private List<Push> toRate(UUID playerId, Instant now) {
        List<UUID> openedIds = new ArrayList<>();
        List<Sex> opened = new ArrayList<>();
        List<UUID> closingIds = new ArrayList<>();
        List<Sex> closing = new ArrayList<>();
        for (RatingNews.ToRate match : ratings.toRate(playerId)) {
            String opening = "rate:" + match.matchId();
            // #394: marked done, the match is pushed no more, not even the reminder.
            if (newsDone.isDone(playerId, opening)) {
                continue;
            }
            if (now.isBefore(match.closesAt().minus(REMINDER_BEFORE))) {
                if (log.claim(playerId, opening, now)) {
                    openedIds.add(match.matchId());
                    opened.addAll(match.leftSexes());
                }
            } else {
                log.claim(playerId, opening, now);
                if (log.claim(playerId, "rate-reminder:" + match.matchId(), now)) {
                    closingIds.add(match.matchId());
                    closing.addAll(match.leftSexes());
                }
            }
        }
        List<Push> pushes = new ArrayList<>();
        if (!opened.isEmpty()) {
            pushes.add(DigestMessages.toRate(openedIds, opened));
        }
        if (!closing.isEmpty()) {
            pushes.add(DigestMessages.reminder(closingIds, closing));
        }
        return pushes;
    }

    /** A new match card once per match; else new ratings once per look at the card. */
    private List<Push> card(UUID playerId, String sport, Instant now) {
        return ratings.cardChange(playerId, sport).map(change -> {
            String ratingsKey = "ratings:" + sport + ":" + change.seenRatingCount();
            if (change.newMatchId() != null) {
                // The new card says it all: no "Nouvelles notes" for the same ratings after it.
                log.claim(playerId, ratingsKey, now);
                return log.claim(playerId, "card:" + change.newMatchId(), now)
                        ? List.of(DigestMessages.newMatchCard()) : List.<Push>of();
            }
            return change.newRatings() > 0 && log.claim(playerId, ratingsKey, now)
                    ? List.of(DigestMessages.newRatings()) : List.<Push>of();
        }).orElse(List.of());
    }

    private List<Push> badges(UUID playerId, String sport, Instant now) {
        List<NewBadge> fresh = badges.unseen(playerId, sport, now).stream()
                .filter(badge -> log.claim(playerId, "badge:" + sport + ":" + badge.code() + ":" + badge.level(), now))
                .toList();
        return fresh.isEmpty() ? List.of() : List.of(DigestMessages.badges(fresh));
    }

    private List<Push> rewards(UUID playerId, String sport, Instant now) {
        List<NewReward> fresh = rewards.unseen(playerId, sport, now).stream()
                .filter(reward -> log.claim(playerId, "reward:" + sport + ":" + reward.kind() + ":" + reward.code(), now))
                .toList();
        return fresh.isEmpty() ? List.of() : List.of(DigestMessages.rewards(fresh));
    }
}
