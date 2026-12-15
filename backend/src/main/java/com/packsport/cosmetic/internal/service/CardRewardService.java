package com.packsport.cosmetic.internal.service;

import com.packsport.badge.BadgeDirectory;
import com.packsport.badge.BadgeDirectory.UnlockedBadge;
import com.packsport.cosmetic.internal.model.CardReward;
import com.packsport.cosmetic.internal.model.Condition;
import com.packsport.cosmetic.internal.model.PlayerCardLook;
import com.packsport.cosmetic.internal.model.PlayerCardReward;
import com.packsport.cosmetic.internal.model.RewardKind;
import com.packsport.cosmetic.internal.repository.PlayerCardLookRepository;
import com.packsport.cosmetic.internal.repository.PlayerCardRewardRepository;
import com.packsport.player.CardLooks.CardLook;
import com.packsport.sport.SportCatalog;
import com.packsport.sport.UnknownSportException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.UUID;

/**
 * US-62 (#300): the rewards that customise a card. They follow from the badges the player
 * unlocked, as stored by the badge module, so a reward stays exactly as long as its badge does;
 * the rows only keep since when it is unlocked and whether the player saw it.
 */
@Service
public class CardRewardService {

    private final BadgeDirectory badges;
    private final PlayerCardRewardRepository rewards;
    private final PlayerCardLookRepository looks;
    private final SportCatalog sports;

    public CardRewardService(BadgeDirectory badges, PlayerCardRewardRepository rewards,
            PlayerCardLookRepository looks, SportCatalog sports) {
        this.badges = badges;
        this.rewards = rewards;
        this.looks = looks;
        this.sports = sports;
    }

    /**
     * Every reward of the catalogue as the player stands with it, after bringing what they
     * unlocked up to date with their badges.
     *
     * @throws UnknownSportException if the sport is not active
     */
    @Transactional
    public List<CardRewardView> rewardsOf(UUID playerId, String sportCode, Instant now) {
        String sport = activeSport(sportCode);
        List<UnlockedBadge> unlocked = badges.unlocked(playerId, sport);
        List<PlayerCardReward> stored = rewards.findByPlayerIdAndSportCode(playerId, sport);
        List<CardRewardView> views = new ArrayList<>();
        for (CardReward reward : CardReward.CATALOGUE) {
            boolean met = reward.condition().met(unlocked);
            Optional<PlayerCardReward> row = stored.stream().filter(candidate -> candidate.is(reward)).findFirst();
            boolean isNew = false;
            if (met && !reward.isFree()) {
                isNew = row.orElseGet(() -> rewards.save(new PlayerCardReward(playerId, sport, reward, now))).isNew();
            } else {
                // Lost with its badge: the match that gave it was deleted.
                row.ifPresent(rewards::delete);
            }
            views.add(new CardRewardView(reward, goal(reward.condition(), met), met,
                    reward.condition().measure(unlocked), reward.condition().target(), isNew));
        }
        return views;
    }

    /** The player looked at their rewards: the new ones are no longer news. */
    @Transactional
    public void markSeen(UUID playerId, String sportCode, Instant now) {
        rewards.findByPlayerIdAndSportCode(playerId, activeSport(sportCode)).forEach(reward -> reward.markSeen(now));
    }

    /** The look of the card: what the player picked, the default piece for one they no longer have. */
    @Transactional(readOnly = true)
    public CardLook lookOf(UUID playerId, String sportCode) {
        return looks.findByPlayerIdAndSportCode(playerId, sportCode).map(PlayerCardLook::look).map(look -> {
            List<UnlockedBadge> unlocked = badges.unlocked(playerId, sportCode);
            return new CardLook(
                    kept(RewardKind.BACKGROUND, look, unlocked),
                    kept(RewardKind.FRAME, look, unlocked),
                    kept(RewardKind.ACCENT, look, unlocked),
                    kept(RewardKind.AURA, look, unlocked),
                    kept(RewardKind.RATING_SHAPE, look, unlocked),
                    kept(RewardKind.RATING_STYLE, look, unlocked),
                    look.settings());
        }).orElse(CardLook.CLASSIC);
    }

    /**
     * Sets the look of the player's card in a sport, all its pieces and settings at once.
     *
     * @throws UnknownSportException    if the sport is not active
     * @throws InvalidCardLookException if a piece does not exist or is not unlocked
     */
    @Transactional
    public void changeLook(UUID playerId, String sportCode, CardLook look) {
        String sport = activeSport(sportCode);
        List<UnlockedBadge> unlocked = badges.unlocked(playerId, sport);
        for (RewardKind kind : RewardKind.values()) {
            requireOwned(kind, kind.in(look), unlocked);
        }
        looks.findByPlayerIdAndSportCode(playerId, sport).ifPresentOrElse(
                picked -> picked.change(look),
                () -> looks.save(new PlayerCardLook(playerId, sport, look)));
    }

    /** The piece the player picked, or the default one if they no longer have it. */
    private static String kept(RewardKind kind, CardLook look, List<UnlockedBadge> unlocked) {
        String code = kind.in(look);
        return owned(kind, code, unlocked) ? code : CardLook.DEFAULT;
    }

    private static void requireOwned(RewardKind kind, String code, List<UnlockedBadge> unlocked) {
        if (!owned(kind, code, unlocked)) {
            throw new InvalidCardLookException("The " + kind.name().toLowerCase() + " " + code
                    + " does not exist or is not unlocked");
        }
    }

    private static boolean owned(RewardKind kind, String code, List<UnlockedBadge> unlocked) {
        return CardReward.find(kind, code).filter(reward -> reward.condition().met(unlocked)).isPresent();
    }

    private String activeSport(String sportCode) {
        return sports.findActive(sportCode).orElseThrow(() -> new UnknownSportException(sportCode)).code();
    }

    private String goal(Condition condition, boolean met) {
        return switch (condition) {
            case Condition.Always _ -> "Pour tout le monde";
            case Condition.OneBadge badge when badge.secret() && !met -> "Débloquer un badge secret";
            case Condition.OneBadge badge -> "Débloquer le badge " + quoted(badge.code());
            case Condition.BadgeAt badge -> "Monter le badge " + quoted(badge.code()) + " au niveau "
                    + badge.metal().label();
            case Condition.FirstAt first -> "Débloquer un badge " + first.metal().label();
            case Condition.SeveralAt several -> "Avoir " + several.count() + " badges " + several.metal().label()
                    + (several.family() == null ? " ou mieux" : " en " + several.family().label());
            case Condition.WholeFamily _ -> "Débloquer tous les badges d’une famille";
            case Condition.Either(Condition.OneBadge one, Condition.OneBadge other) ->
                    "Débloquer le badge " + quoted(one.code()) + " ou " + quoted(other.code());
            case Condition.Either either -> goal(either.first(), met) + ", ou " + continued(goal(either.second(), met));
            case Condition.Both both -> goal(both.first(), met) + " et " + continued(goal(both.second(), met));
            case Condition.FamilySet set -> "Débloquer " + set.count() + " badges " + set.family().label();
        };
    }

    private String quoted(String badgeCode) {
        return "« " + badges.titleOf(badgeCode).orElseThrow() + " »";
    }

    /** The second half of a sentence: "Débloquer…" becomes "débloquer…". */
    private static String continued(String goal) {
        return goal.substring(0, 1).toLowerCase(Locale.FRENCH) + goal.substring(1);
    }
}
