package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import com.packsport.badge.internal.model.BadgeTier;
import com.packsport.match.MatchResult;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.support.StaticListableBeanFactory;
import org.springframework.context.annotation.ComponentScan;
import org.springframework.context.annotation.Configuration;
import org.springframework.test.context.ContextConfiguration;
import org.springframework.test.context.junit.jupiter.SpringExtension;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.OptionalDouble;
import java.util.UUID;
import java.util.function.IntFunction;
import java.util.stream.IntStream;

import static org.assertj.core.api.Assertions.assertThat;

/** The eight feats of the mythic level (#316), each just short of its goal and right on it. */
@ExtendWith(SpringExtension.class)
@ContextConfiguration(classes = FeatsTest.Catalogue.class)
class FeatsTest {

    /** The badges alone, without the database. */
    @Configuration
    @ComponentScan(basePackageClasses = BadgeRule.class)
    static class Catalogue {
    }

    private static final Instant START = Instant.parse("2000-01-03T18:00:00Z");
    private static final UUID MATE = UUID.randomUUID();

    @Autowired
    private List<BadgeRule> catalogue;

    private static PlayerRecord.Game game(int week, MatchResult result, int goals, OptionalDouble overall,
            List<UUID> mates) {
        return new PlayerRecord.Game(UUID.randomUUID(), START.plus(7L * week, ChronoUnit.DAYS), "Le Five", 3, 1,
                result, goals, 0, false, overall, Map.of(), mates, false);
    }

    private static PlayerRecord record(List<PlayerRecord.Game> games) {
        return new PlayerRecord(games, 0, 0, List.of(), List.of(), 0, START);
    }

    private static PlayerRecord games(int count, IntFunction<PlayerRecord.Game> each) {
        return record(IntStream.range(0, count).mapToObj(each).toList());
    }

    private static PlayerRecord plain(int count) {
        return games(count, week -> game(week, MatchResult.WIN, 0, OptionalDouble.empty(), List.of()));
    }

    private static PlayerRecord rated(List<Double> ratings) {
        return games(ratings.size(), week -> game(week, MatchResult.WIN, 0, OptionalDouble.of(ratings.get(week)),
                List.of()));
    }

    /** The other rules, as Spring hands them to the two feats that read them. */
    private static ObjectProvider<BadgeRule> rules(List<BadgeRule> rules) {
        StaticListableBeanFactory factory = new StaticListableBeanFactory();
        rules.forEach(rule -> factory.addBean(rule.code(), rule));
        return factory.getBeanProvider(BadgeRule.class);
    }

    /** A badge with levels whose measure is set by hand. */
    private static BadgeRule levels(String code, BadgeFamily family, int measure) {
        return new Levels(code, code, family, List.of(1, 2, 3, 4, 5, 6), String::valueOf) {
            @Override
            public int measure(PlayerRecord record) {
                return measure;
            }
        };
    }

    private static BadgeRule secret(String code, boolean earned) {
        return new OneLevel(code, code, BadgeFamily.SECRET, code) {
            @Override
            boolean earned(PlayerRecord record) {
                return earned;
            }

            @Override
            public boolean secret() {
                return true;
            }
        };
    }

    @Test
    void eightFeatsAtLeastOneInEachFamilyAndMythicFromTheirOnlyLevel() {
        List<BadgeRule> feats = catalogue.stream().filter(BadgeRule::mythic).toList();
        assertThat(feats).extracting(BadgeRule::code).containsExactlyInAnyOrder("IMMORTAL", "TWO_YEARS",
                "THOUSAND_GOALS", "INVINCIBLE", "BROTHERS", "UNTOUCHABLE", "LIVING_LEGEND", "IN_THE_SECRET");
        assertThat(feats).extracting(BadgeRule::family).contains(BadgeFamily.values());
        assertThat(feats).allSatisfy(feat -> {
            assertThat(feat.thresholds()).hasSize(1);
            assertThat(feat.tier(0)).isEmpty();
            assertThat(feat.tier(1)).contains(BadgeTier.MYTHIC);
            assertThat(feat.secret()).isFalse();
            // Written on the card, on one line of a phone (#307).
            assertThat(feat.title()).hasSizeLessThanOrEqualTo(20);
            assertThat(feat.level(record(List.of()))).isZero();
        });
        assertThat(catalogue).extracting(BadgeRule::code).doesNotHaveDuplicates();
        assertThat(catalogue).extracting(BadgeRule::title).doesNotHaveDuplicates();
    }

    @Test
    void theOtherBadgesNeverGetMythic() {
        assertThat(catalogue).filteredOn(rule -> !rule.mythic())
                .allSatisfy(rule -> assertThat(rule.tier(rule.thresholds().size()))
                        .isNotEqualTo(Optional.of(BadgeTier.MYTHIC)));
    }

    @Test
    void immortalIsAThousandMatches() {
        assertThat(new ImmortalFeat().level(plain(999))).isZero();
        assertThat(new ImmortalFeat().measure(plain(999))).isEqualTo(999);
        assertThat(new ImmortalFeat().level(plain(1000))).isOne();
    }

    @Test
    void twoYearsIsAHundredAndFourWeeksInARow() {
        assertThat(new TwoYearsFeat().level(plain(103))).isZero();
        assertThat(new TwoYearsFeat().level(plain(104))).isOne();
        // A week off in the middle starts again from one.
        assertThat(new TwoYearsFeat().measure(games(104, week -> game(week < 50 ? week : week + 1, MatchResult.WIN, 0,
                OptionalDouble.empty(), List.of())))).isEqualTo(54);
    }

    @Test
    void aThousandGoals() {
        assertThat(new ThousandGoalsFeat().level(games(333, week -> game(week, MatchResult.WIN, 3,
                OptionalDouble.empty(), List.of())))).isZero();
        assertThat(new ThousandGoalsFeat().level(games(334, week -> game(week, MatchResult.WIN, 3,
                OptionalDouble.empty(), List.of())))).isOne();
    }

    @Test
    void invincibleIsFiftyMatchesWithoutADefeatDrawsIncluded() {
        IntFunction<PlayerRecord.Game> unbeaten = week -> game(week, week % 2 == 0 ? MatchResult.WIN
                : MatchResult.DRAW, 0, OptionalDouble.empty(), List.of());
        assertThat(new InvincibleFeat().level(games(49, unbeaten))).isZero();
        assertThat(new InvincibleFeat().level(games(50, unbeaten))).isOne();
        assertThat(new InvincibleFeat().measure(games(60, week -> week == 30
                ? game(week, MatchResult.LOSS, 0, OptionalDouble.empty(), List.of())
                : unbeaten.apply(week)))).isEqualTo(30);
    }

    @Test
    void brothersIsFiveHundredMatchesWithTheSameTeammate() {
        assertThat(new BrothersFeat().level(games(499, week -> game(week, MatchResult.WIN, 0, OptionalDouble.empty(),
                List.of(MATE))))).isZero();
        assertThat(new BrothersFeat().level(games(500, week -> game(week, MatchResult.WIN, 0, OptionalDouble.empty(),
                List.of(MATE, UUID.randomUUID()))))).isOne();
        // 600 matches, never twice with the same one.
        assertThat(new BrothersFeat().measure(games(600, week -> game(week, MatchResult.WIN, 0,
                OptionalDouble.empty(), List.of(UUID.randomUUID()))))).isOne();
    }

    @Test
    void untouchableIsNineOnAverageOverTenRatedMatchesInARow() {
        UntouchableFeat feat = new UntouchableFeat();
        List<Double> nines = new ArrayList<>(Collections.nCopies(9, 9.0));
        assertThat(feat.measure(rated(nines))).as("nine matches are not enough").isZero();
        nines.add(8.9);
        assertThat(feat.measure(rated(nines))).isEqualTo(89);
        assertThat(feat.level(rated(nines))).isZero();
        // The mean counts, not every match: 10 makes up for 8.
        List<Double> mixed = new ArrayList<>(List.of(8.0, 10.0, 9.0, 9.0, 9.0, 9.0, 9.0, 9.0, 9.0, 9.0));
        assertThat(feat.level(rated(mixed))).isOne();
        // A bad evening after it takes nothing back.
        mixed.add(3.0);
        assertThat(feat.level(rated(mixed))).isOne();
    }

    @Test
    void aLivingLegendHasALegendInEachOfTheFiveFamilies() {
        List<BadgeRule> four = new ArrayList<>(List.of(levels("A", BadgeFamily.PROGRESSION, 6),
                levels("B", BadgeFamily.REGULARITY, 6), levels("C", BadgeFamily.PERFORMANCE, 6),
                levels("D", BadgeFamily.PERFORMANCE, 6), levels("E", BadgeFamily.RECOGNITION, 6),
                levels("F", BadgeFamily.COLLECTIVE, 5)));
        PlayerRecord any = record(List.of());
        assertThat(new LivingLegendFeat(rules(four)).measure(any)).isEqualTo(4);
        assertThat(new LivingLegendFeat(rules(four)).level(any)).isZero();
        four.add(levels("G", BadgeFamily.COLLECTIVE, 6));
        assertThat(new LivingLegendFeat(rules(four)).level(any)).isOne();
    }

    @Test
    void inTheSecretIsEverySecretBadgeOfToday() {
        // The goal is written down: this fails when a secret badge is added, to choose what to do.
        assertThat(catalogue).filteredOn(BadgeRule::secret).hasSize(InTheSecretFeat.SECRETS);

        List<BadgeRule> secrets = new ArrayList<>();
        for (int i = 1; i < InTheSecretFeat.SECRETS; i++) {
            secrets.add(secret("S" + i, true));
        }
        secrets.add(secret("LAST", false));
        PlayerRecord any = record(List.of());
        assertThat(new InTheSecretFeat(rules(secrets)).level(any)).isZero();
        secrets.add(secret("FOUND", true));
        assertThat(new InTheSecretFeat(rules(secrets)).level(any)).isOne();
    }
}
