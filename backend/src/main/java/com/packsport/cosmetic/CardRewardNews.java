package com.packsport.cosmetic;

import com.packsport.cosmetic.internal.service.CardRewardService;
import com.packsport.cosmetic.internal.service.CardRewardView;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

/**
 * The card rewards a player unlocked and has not seen yet (#382), for the notification module:
 * rewards follow the badges, which are brought up to date when they are read, so no action
 * announces them.
 */
@Component
public class CardRewardNews {

    private final CardRewardService rewards;

    CardRewardNews(CardRewardService rewards) {
        this.rewards = rewards;
    }

    /**
     * @param kind  BACKGROUND, FRAME, AURA, ACCENT, RATING_SHAPE, RATING_STYLE or RATING_NUMBER
     * @param title the piece's name, e.g. "Flammes"
     */
    public record NewReward(String kind, String code, String title) {
    }

    /** Brings the rewards up to date with the stored badges, as reading them does. */
    public List<NewReward> unseen(UUID playerId, String sportCode, Instant now) {
        return rewards.rewardsOf(playerId, sportCode, now).stream()
                .filter(CardRewardView::isNew)
                .map(view -> new NewReward(view.reward().kind().name(), view.reward().code(), view.reward().title()))
                .toList();
    }
}
