package com.packsport.notification.internal.service;

import com.packsport.badge.BadgeDirectory.NewBadge;
import com.packsport.cosmetic.CardRewardNews.NewReward;
import com.packsport.notification.internal.model.PushCategory;
import com.packsport.notification.internal.service.NoticeMessages.Push;
import com.packsport.player.Sex;

import java.util.List;
import java.util.Map;
import java.util.UUID;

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

    /**
     * @param matchIds  the matches just opened: one opens "Noter" at it (#393)
     * @param leftSexes the teammates left to rate in them
     */
    public static Push toRate(List<UUID> matchIds, List<Sex> leftSexes) {
        return new Push(PushCategory.RATINGS, new PushMessage(
                NoticeMessages.agreeAll(leftSexes, "Tes coéquipiers t’attendent", "Tes coéquipières t’attendent"),
                waiting(leftSexes) + " ta note", NewsTargets.rate(matchIds), "rate"));
    }

    /**
     * @param matchIds  the matches closing soon: one opens "Noter" at it (#393)
     * @param leftSexes the teammates left to rate in them
     */
    public static Push reminder(List<UUID> matchIds, List<Sex> leftSexes) {
        return new Push(PushCategory.RATINGS, new PushMessage(
                "Le vote ferme bientôt",
                "Plus que quelques heures : " + waiting(leftSexes) + " ta note", NewsTargets.rate(matchIds),
                "rate"));
    }

    public static Push newMatchCard() {
        return new Push(PushCategory.CARD_AND_BADGES, new PushMessage(
                "Nouvelle carte dispo !", "La carte de ton dernier match t’attend", NewsTargets.card(), "card"));
    }

    public static Push newRatings() {
        return new Push(PushCategory.CARD_AND_BADGES, new PushMessage(
                "Nouvelles notes !", "Ta carte a bougé, va voir", NewsTargets.card(), "card"));
    }

    public static Push badges(List<NewBadge> badges) {
        if (badges.size() == 1) {
            NewBadge badge = badges.getFirst();
            String body = badge.tier() == null ? badge.title()
                    : badge.title() + " · " + TIERS.getOrDefault(badge.tier(), badge.tier());
            return new Push(PushCategory.CARD_AND_BADGES,
                    new PushMessage("Nouveau badge !", body, NewsTargets.badges(), "badges"));
        }
        return new Push(PushCategory.CARD_AND_BADGES, new PushMessage(
                badges.size() + " nouveaux badges", "Va voir ta vitrine", NewsTargets.badges(), "badges"));
    }

    public static Push rewards(List<NewReward> rewards) {
        if (rewards.size() == 1) {
            NewReward reward = rewards.getFirst();
            return new Push(PushCategory.CARD_AND_BADGES, new PushMessage("Nouvelle récompense !",
                    KINDS.getOrDefault(reward.kind(), reward.kind()) + " · " + reward.title(), NewsTargets.rewards(),
                    "rewards"));
        }
        return new Push(PushCategory.CARD_AND_BADGES, new PushMessage(
                rewards.size() + " récompenses pour ta carte", "Va la personnaliser", NewsTargets.rewards(), "rewards"));
    }

    /** "1 joueuse attend", "3 joueurs attendent", as the home page counts them. */
    private static String waiting(List<Sex> sexes) {
        return sexes.size() > 1
                ? sexes.size() + " " + NoticeMessages.agreeAll(sexes, "joueurs attendent", "joueuses attendent")
                : sexes.size() + " " + NoticeMessages.agreeAll(sexes, "joueur attend", "joueuse attend");
    }
}
