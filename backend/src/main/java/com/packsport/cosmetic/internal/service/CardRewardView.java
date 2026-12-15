package com.packsport.cosmetic.internal.service;

import com.packsport.cosmetic.internal.model.CardReward;

/**
 * A reward of the catalogue as one player stands with it.
 *
 * @param goal    what it takes, in French: "Débloquer 5 badges Régularité"
 * @param measure how far the player is, up to the target
 * @param isNew   unlocked since the player last looked at their rewards
 */
public record CardRewardView(CardReward reward, String goal, boolean unlocked, int measure, int target,
        boolean isNew) {
}
