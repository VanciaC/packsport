package com.packsport.cosmetic.internal.model;

import com.packsport.badge.BadgeDirectory.UnlockedBadge;
import com.packsport.cosmetic.internal.model.Condition.BadgeAt;
import com.packsport.cosmetic.internal.model.Condition.Both;
import com.packsport.cosmetic.internal.model.Condition.Either;
import com.packsport.cosmetic.internal.model.Condition.FamilySet;
import com.packsport.cosmetic.internal.model.Condition.FirstAt;
import com.packsport.cosmetic.internal.model.Condition.OneBadge;
import com.packsport.cosmetic.internal.model.Condition.SeveralAt;
import com.packsport.cosmetic.internal.model.Condition.WholeFamily;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import java.util.List;
import java.util.stream.IntStream;

import static org.assertj.core.api.Assertions.assertThat;

class CardRewardTest {

    private static UnlockedBadge badge(String code, Family family, Metal tier) {
        return new UnlockedBadge(code, family.name(), tier == null ? null : tier.name());
    }

    @Test
    void codesAreUniqueWithinAKindAndEachKindStartsWithItsDefault() {
        for (RewardKind kind : RewardKind.values()) {
            List<CardReward> ofKind = CardReward.CATALOGUE.stream().filter(reward -> reward.kind() == kind).toList();
            assertThat(ofKind).extracting(CardReward::code).doesNotHaveDuplicates();
            assertThat(ofKind.getFirst().isDefault()).isTrue();
        }
    }

    @Test
    void onlyTheFreePiecesAreThereFromTheStart() {
        assertThat(CardReward.CATALOGUE).allSatisfy(
                reward -> assertThat(reward.condition().met(List.of())).as(reward.code()).isEqualTo(reward.isFree()));
        assertThat(CardReward.CATALOGUE).filteredOn(CardReward::isDefault).allMatch(CardReward::isFree);
    }

    /** #317: what a player unlocked before the new pieces came still takes what it took. */
    @Test
    void thePiecesOfTheFirstCatalogueKeepTheirCondition() {
        assertThat(condition(RewardKind.BACKGROUND, "PITCH")).isEqualTo(new OneBadge("FIRST_MATCH", false));
        assertThat(condition(RewardKind.BACKGROUND, "NET")).isEqualTo(new OneBadge("FIRST_GOAL", false));
        assertThat(condition(RewardKind.BACKGROUND, "FLOODLIGHTS")).isEqualTo(new OneBadge("NIGHT_OWL", false));
        assertThat(condition(RewardKind.BACKGROUND, "JERSEY")).isEqualTo(new OneBadge("CLUB_LIFE", false));
        assertThat(condition(RewardKind.BACKGROUND, "CHECKERS")).isEqualTo(new OneBadge("NIL_NIL", true));
        assertThat(condition(RewardKind.BACKGROUND, "CONFETTI")).isEqualTo(new OneBadge("MAN_OF_THE_MATCH", false));
        assertThat(condition(RewardKind.BACKGROUND, "AURORA")).isEqualTo(new FirstAt(Metal.LEGEND));
        for (Metal metal : List.of(Metal.BRONZE, Metal.SILVER, Metal.GOLD, Metal.PLATINUM, Metal.DIAMOND,
                Metal.LEGEND)) {
            assertThat(condition(RewardKind.FRAME, metal.name())).isEqualTo(new FirstAt(metal));
        }
        assertThat(condition(RewardKind.ACCENT, "GREEN")).isEqualTo(new FamilySet(Family.PROGRESSION, 5));
        assertThat(condition(RewardKind.ACCENT, "PINK")).isEqualTo(new FamilySet(Family.SECRET, 3));
    }

    /** #317: each of the eight feats unlocks a whole mythic set. */
    @ParameterizedTest
    @CsvSource({
            "LIVING_LEGEND, SUPERNOVA, STAR_BIRTH", "IN_THE_SECRET, SUPERNOVA, STAR_BIRTH",
            "THOUSAND_GOALS, NUMBER_TEN, GRAND_FINAL", "UNTOUCHABLE, NUMBER_TEN, GRAND_FINAL",
            "IMMORTAL, TIMELESS, ETERNAL_SHIRTS", "TWO_YEARS, TIMELESS, ETERNAL_SHIRTS",
            "INVINCIBLE, UNBEATEN, CHAMPIONS_TUNNEL", "BROTHERS, UNBEATEN, CHAMPIONS_TUNNEL"})
    void aFeatUnlocksAFrameABackgroundAndAnAura(String feat, String set, String background) {
        List<UnlockedBadge> badges = List.of(badge(feat, Family.PERFORMANCE, Metal.MYTHIC));
        assertThat(condition(RewardKind.FRAME, set).met(badges)).isTrue();
        assertThat(condition(RewardKind.AURA, set).met(badges)).isTrue();
        assertThat(condition(RewardKind.BACKGROUND, background).met(badges)).isTrue();
        assertThat(CardReward.CATALOGUE).filteredOn(reward -> reward.condition() instanceof Either
                && reward.condition().met(badges)).hasSize(3);
    }

    @Test
    void aBadgeAtALevel() {
        Condition gold = new BadgeAt("MATCHES", Metal.GOLD);
        assertThat(gold.met(List.of(badge("MATCHES", Family.REGULARITY, Metal.SILVER)))).isFalse();
        assertThat(gold.met(List.of(badge("GOALS", Family.PERFORMANCE, Metal.LEGEND)))).isFalse();
        assertThat(gold.met(List.of(badge("MATCHES", Family.REGULARITY, Metal.GOLD)))).isTrue();
        assertThat(gold.met(List.of(badge("MATCHES", Family.REGULARITY, Metal.LEGEND)))).isTrue();
    }

    @Test
    void severalBadgesAtALevelInAFamilyOrInAll() {
        List<UnlockedBadge> badges = List.of(badge("GOALS", Family.PERFORMANCE, Metal.LEGEND),
                badge("WINS", Family.PERFORMANCE, Metal.DIAMOND), badge("MATCHES", Family.REGULARITY, Metal.LEGEND),
                badge("FIRST_GOAL", Family.PERFORMANCE, null));
        assertThat(new SeveralAt(2, Metal.LEGEND, Family.PERFORMANCE).measure(badges)).isOne();
        assertThat(new SeveralAt(2, Metal.DIAMOND, Family.PERFORMANCE).met(badges)).isTrue();
        assertThat(new SeveralAt(2, Metal.LEGEND, null).met(badges)).isTrue();
        assertThat(new SeveralAt(4, Metal.BRONZE, null).measure(badges)).isEqualTo(3);
    }

    @Test
    void oneWayOrTheOtherAndBothAtOnce() {
        Condition goal = new OneBadge("FIRST_GOAL", false);
        Condition match = new OneBadge("FIRST_MATCH", false);
        UnlockedBadge scored = badge("FIRST_GOAL", Family.PERFORMANCE, null);
        UnlockedBadge played = badge("FIRST_MATCH", Family.REGULARITY, null);
        assertThat(new Either(goal, match).met(List.of())).isFalse();
        assertThat(new Either(goal, match).met(List.of(played))).isTrue();
        assertThat(new Both(goal, match).measure(List.of(scored))).isOne();
        assertThat(new Both(goal, match).met(List.of(scored))).isFalse();
        assertThat(new Both(goal, match).met(List.of(scored, played))).isTrue();
    }

    @Test
    void aWholeFamilyIsEveryBadgeOfOne() {
        List<UnlockedBadge> secrets = IntStream.range(0, Family.SECRET.size())
                .mapToObj(index -> badge("SECRET_" + index, Family.SECRET, null)).toList();
        assertThat(new WholeFamily().met(secrets)).isTrue();
        assertThat(new WholeFamily().met(secrets.subList(1, secrets.size()))).isFalse();
    }

    private static Condition condition(RewardKind kind, String code) {
        return CardReward.find(kind, code).orElseThrow().condition();
    }

    @Test
    void oneBadge() {
        Condition goal = new OneBadge("FIRST_GOAL", false);
        assertThat(goal.met(List.of(badge("FIRST_MATCH", Family.REGULARITY, null)))).isFalse();
        assertThat(goal.met(List.of(badge("FIRST_GOAL", Family.PERFORMANCE, null)))).isTrue();
    }

    @Test
    void aBadgeAtAHigherLevelCountsForTheLowerOnes() {
        List<UnlockedBadge> badges = List.of(badge("PEAK", Family.PROGRESSION, Metal.PLATINUM),
                badge("FIRST_GOAL", Family.PERFORMANCE, null));
        assertThat(new FirstAt(Metal.BRONZE).met(badges)).isTrue();
        assertThat(new FirstAt(Metal.PLATINUM).met(badges)).isTrue();
        assertThat(new FirstAt(Metal.DIAMOND).met(badges)).isFalse();
    }

    @Test
    void aFamilyCountsItsOwnBadgesUpToTheTarget() {
        Condition two = new FamilySet(Family.REGULARITY, 2);
        UnlockedBadge regular = badge("MATCHES", Family.REGULARITY, Metal.GOLD);
        UnlockedBadge other = badge("GOALS", Family.PERFORMANCE, Metal.GOLD);
        assertThat(two.measure(List.of(regular, other))).isOne();
        assertThat(two.met(List.of(regular, other))).isFalse();
        assertThat(two.measure(List.of(regular, regular, regular))).isEqualTo(2);
        assertThat(two.met(List.of(regular, regular))).isTrue();
    }
}
