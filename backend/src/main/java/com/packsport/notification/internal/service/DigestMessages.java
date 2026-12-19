package com.packsport.notification.internal.service;

import com.packsport.badge.BadgeDirectory.NewBadge;
import com.packsport.cosmetic.CardRewardNews.NewReward;
import com.packsport.notification.internal.model.PushCategory;
import com.packsport.notification.internal.service.NoticeMessages.Push;
import com.packsport.player.Sex;

import java.util.List;
import java.util.Map;

/**
 * What the periodic check pushes (#382), in the words of "Du nouveau !": the teammates to rate,
 * the reminder before rating closes, a new card or new ratings, new badges, new card rewards.
 * Several of a kind found together make one push.
 */
public final class DigestMessages {

    private static final Map<String, String> TIERS = Map.of("BRONZE", "Bronze", "SILVER", "Argent", "GOLD", "Or",
            "PLATINUM", "Platine", "DIAMOND", "Diamant", "LEGEND", "Légende", "MYTHIC", "Mythique");
    private static final Map<String, String> KINDS = Map.of("BACKGROUND", "Fond", "FRAME", "Cadre", "AURA", "Aura",
            "ACCENT", "Couleur", "RATING_SHAPE", "Forme de la note", "RATING_STYLE", "Style de la note",
            "RATING_NUMBER", "Chiffre de la note");

    private DigestMessages() {
    }

    /** @param leftSexes the teammates left to rate in the matches just opened */
    public static Push toRate(List<Sex> leftSexes) {
        return new Push(PushCategory.RATINGS, new PushMessage(
                NoticeMessages.agreeAll(leftSexes, "Tes coéquipiers t’attendent", "Tes coéquipières t’attendent"),
                waiting(leftSexes) + " ta note", "/rate", "rate"));
    }

    /** @param leftSexes the teammates left to rate in the matches closing soon */
    public static Push reminder(List<Sex> leftSexes) {
        return new Push(PushCategory.RATINGS, new PushMessage(
                "Le vote ferme bientôt",
                "Plus que quelques heures : " + waiting(leftSexes) + " ta note", "/rate", "rate"));
    }

    public static Push newMatchCard() {
        return new Push(PushCategory.CARD_AND_BADGES, new PushMessage(
                "Nouvelle carte dispo !", "La carte de ton dernier match t’attend", "/card", "card"));
    }

    public static Push newRatings() {
        return new Push(PushCategory.CARD_AND_BADGES, new PushMessage(
                "Nouvelles notes !", "Ta carte a bougé, va voir", "/card", "card"));
    }

    public static Push badges(List<NewBadge> badges) {
        if (badges.size() == 1) {
            NewBadge badge = badges.getFirst();
            String body = badge.tier() == null ? badge.title()
                    : badge.title() + " · " + TIERS.getOrDefault(badge.tier(), badge.tier());
            return new Push(PushCategory.CARD_AND_BADGES,
                    new PushMessage("Nouveau badge !", body, "/card?section=badges", "badges"));
        }
        return new Push(PushCategory.CARD_AND_BADGES, new PushMessage(
                badges.size() + " nouveaux badges", "Va voir ta vitrine", "/card?section=badges", "badges"));
    }

    public static Push rewards(List<NewReward> rewards) {
        if (rewards.size() == 1) {
            NewReward reward = rewards.getFirst();
            return new Push(PushCategory.CARD_AND_BADGES, new PushMessage("Nouvelle récompense !",
                    KINDS.getOrDefault(reward.kind(), reward.kind()) + " · " + reward.title(), "/card-look",
                    "rewards"));
        }
        return new Push(PushCategory.CARD_AND_BADGES, new PushMessage(
                rewards.size() + " récompenses pour ta carte", "Va la personnaliser", "/card-look", "rewards"));
    }

    /** "1 joueuse attend", "3 joueurs attendent", as the home page counts them. */
    private static String waiting(List<Sex> sexes) {
        return sexes.size() > 1
                ? sexes.size() + " " + NoticeMessages.agreeAll(sexes, "joueurs attendent", "joueuses attendent")
                : sexes.size() + " " + NoticeMessages.agreeAll(sexes, "joueur attend", "joueuse attend");
    }
}
