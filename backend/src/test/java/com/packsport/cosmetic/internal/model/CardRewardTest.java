package com.packsport.cosmetic.internal.model;

import com.packsport.badge.BadgeDirectory.UnlockedBadge;
import com.packsport.cosmetic.internal.model.Condition.FamilySet;
import com.packsport.cosmetic.internal.model.Condition.FirstAt;
import com.packsport.cosmetic.internal.model.Condition.OneBadge;
import org.junit.jupiter.api.Test;

import java.util.List;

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
    void onlyTheDefaultPiecesAreFree() {
        assertThat(CardReward.CATALOGUE).allSatisfy(
                reward -> assertThat(reward.condition().met(List.of())).as(reward.code()).isEqualTo(reward.isDefault()));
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
