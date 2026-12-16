package com.packsport.cosmetic.internal.service;

import com.packsport.badge.BadgeDirectory.UnlockedBadge;
import com.packsport.cosmetic.internal.model.CardReward;
import com.packsport.cosmetic.internal.model.RewardKind;
import com.packsport.player.CardLooks.CardLook;

import java.util.List;

/** The pieces of a look against the badges of its player: each must be one they unlocked. */
final class OwnedPieces {

    private OwnedPieces() {
    }

    /** The look with the default piece for each one that no longer exists or was lost. */
    static CardLook kept(CardLook look, List<UnlockedBadge> unlocked) {
        return new CardLook(
                kept(RewardKind.BACKGROUND, look, unlocked),
                kept(RewardKind.FRAME, look, unlocked),
                kept(RewardKind.ACCENT, look, unlocked),
                kept(RewardKind.AURA, look, unlocked),
                kept(RewardKind.RATING_SHAPE, look, unlocked),
                kept(RewardKind.RATING_STYLE, look, unlocked),
                kept(RewardKind.RATING_NUMBER, look, unlocked),
                look.settings());
    }

    /** @throws InvalidCardLookException if a piece does not exist or is not unlocked */
    static void require(CardLook look, List<UnlockedBadge> unlocked) {
        for (RewardKind kind : RewardKind.values()) {
            String code = kind.in(look);
            if (!owned(kind, code, unlocked)) {
                throw new InvalidCardLookException("The " + kind.name().toLowerCase() + " " + code
                        + " does not exist or is not unlocked");
            }
        }
    }

    private static String kept(RewardKind kind, CardLook look, List<UnlockedBadge> unlocked) {
        String code = kind.in(look);
        return owned(kind, code, unlocked) ? code : CardLook.DEFAULT;
    }

    private static boolean owned(RewardKind kind, String code, List<UnlockedBadge> unlocked) {
        return CardReward.find(kind, code).filter(reward -> reward.condition().met(unlocked)).isPresent();
    }
}
