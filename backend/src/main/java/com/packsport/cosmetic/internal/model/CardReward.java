package com.packsport.cosmetic.internal.model;

import com.packsport.cosmetic.internal.model.Condition.Always;
import com.packsport.cosmetic.internal.model.Condition.FamilySet;
import com.packsport.cosmetic.internal.model.Condition.FirstAt;
import com.packsport.cosmetic.internal.model.Condition.OneBadge;
import com.packsport.player.CardLooks.CardLook;

import java.util.List;
import java.util.Optional;

/**
 * A piece of a card's look (#300). The catalogue is code, like the badges'; how each piece is
 * drawn is the app's business, found by its kind and code.
 *
 * @param code  stable, stored with what the players unlocked and picked: never renamed; unique
 *              within its kind
 * @param title what the player reads, in French
 */
public record CardReward(RewardKind kind, String code, String title, Condition condition) {

    /** In the order the screen shows them, the default piece of each kind first. */
    public static final List<CardReward> CATALOGUE = List.of(
            background(CardLook.DEFAULT, "Classique", new Always()),
            background("PITCH", "Terrain", new OneBadge("FIRST_MATCH", false)),
            background("NET", "Filet", new OneBadge("FIRST_GOAL", false)),
            background("FLOODLIGHTS", "Projecteurs", new OneBadge("NIGHT_OWL", false)),
            background("JERSEY", "Maillot", new OneBadge("CLUB_LIFE", false)),
            background("CHECKERS", "Damier", new OneBadge("NIL_NIL", true)),
            background("CONFETTI", "Confettis", new OneBadge("MAN_OF_THE_MATCH", false)),
            background("AURORA", "Aurore", new FirstAt(Metal.LEGEND)),

            frame(CardLook.DEFAULT, "Classique", new Always()),
            frame("BRONZE", "Bronze", new FirstAt(Metal.BRONZE)),
            frame("SILVER", "Argent", new FirstAt(Metal.SILVER)),
            frame("GOLD", "Or", new FirstAt(Metal.GOLD)),
            frame("PLATINUM", "Platine", new FirstAt(Metal.PLATINUM)),
            frame("DIAMOND", "Diamant", new FirstAt(Metal.DIAMOND)),
            frame("LEGEND", "Légende", new FirstAt(Metal.LEGEND)),

            accent(CardLook.DEFAULT, "Jaune", new Always()),
            accent("GREEN", "Vert", new FamilySet(Family.PROGRESSION, 5)),
            accent("BLUE", "Bleu", new FamilySet(Family.REGULARITY, 5)),
            accent("ORANGE", "Orange", new FamilySet(Family.PERFORMANCE, 5)),
            accent("VIOLET", "Violet", new FamilySet(Family.RECOGNITION, 5)),
            accent("TEAL", "Turquoise", new FamilySet(Family.COLLECTIVE, 5)),
            accent("PINK", "Framboise", new FamilySet(Family.SECRET, 3)));

    public static Optional<CardReward> find(RewardKind kind, String code) {
        return CATALOGUE.stream().filter(reward -> reward.kind == kind && reward.code.equals(code)).findFirst();
    }

    /** A default piece: everyone has it, so it is neither stored nor ever new. */
    public boolean isDefault() {
        return code.equals(CardLook.DEFAULT);
    }

    private static CardReward background(String code, String title, Condition condition) {
        return new CardReward(RewardKind.BACKGROUND, code, title, condition);
    }

    private static CardReward frame(String code, String title, Condition condition) {
        return new CardReward(RewardKind.FRAME, code, title, condition);
    }

    private static CardReward accent(String code, String title, Condition condition) {
        return new CardReward(RewardKind.ACCENT, code, title, condition);
    }
}
