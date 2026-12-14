package com.packsport.badge.internal.service.rule;

import com.packsport.match.MatchResult;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.OptionalDouble;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

/** The badges of spec §5, each on a history written by hand. */
class BadgeRulesTest {

    private static final Instant NOW = Instant.parse("2026-12-14T12:00:00Z");
    private static final Instant START = Instant.parse("2026-09-07T18:00:00Z");

    /** A game won 3-1, nothing else, a week after the previous one. */
    private static PlayerRecord.Game game(int week) {
        return new PlayerRecord.Game(UUID.randomUUID(), START.plus(7L * week, ChronoUnit.DAYS), "Le Five Paris 13",
                3, 1, MatchResult.WIN, 0, 0, false, OptionalDouble.empty(), Map.of());
    }

    private static List<PlayerRecord.Game> games(int count) {
        List<PlayerRecord.Game> games = new ArrayList<>();
        for (int i = 0; i < count; i++) {
            games.add(game(i));
        }
        return games;
    }

    private static PlayerRecord record(List<PlayerRecord.Game> games) {
        return new PlayerRecord(games, 0, 0, List.of(), List.of(), NOW);
    }

    private static PlayerRecord.Game with(PlayerRecord.Game game, int goals, int assists) {
        return new PlayerRecord.Game(game.matchId(), game.playedAt(), game.location(), game.goalsFor(),
                game.goalsAgainst(), game.result(), goals, assists, game.manOfTheMatch(), game.overall(),
                game.categories());
    }

    private static PlayerRecord.Game result(PlayerRecord.Game game, MatchResult result, int goalsFor,
            int goalsAgainst) {
        return new PlayerRecord.Game(game.matchId(), game.playedAt(), game.location(), goalsFor, goalsAgainst,
                result, game.goals(), game.assists(), game.manOfTheMatch(), game.overall(), game.categories());
    }

    private static PlayerRecord.Game motm(PlayerRecord.Game game) {
        return new PlayerRecord.Game(game.matchId(), game.playedAt(), game.location(), game.goalsFor(),
                game.goalsAgainst(), game.result(), game.goals(), game.assists(), true, game.overall(),
                game.categories());
    }

    private static PlayerRecord.Game at(PlayerRecord.Game game, Instant playedAt, String location) {
        return new PlayerRecord.Game(game.matchId(), playedAt, location, game.goalsFor(), game.goalsAgainst(),
                game.result(), game.goals(), game.assists(), game.manOfTheMatch(), game.overall(), game.categories());
    }

    /** Games rated with these overall values, and one category with the same values plus offset. */
    private static List<PlayerRecord.Game> rated(double... overall) {
        List<PlayerRecord.Game> games = new ArrayList<>();
        for (int i = 0; i < overall.length; i++) {
            PlayerRecord.Game base = game(i);
            games.add(new PlayerRecord.Game(base.matchId(), base.playedAt(), base.location(), 3, 1, MatchResult.WIN,
                    0, 0, false, OptionalDouble.of(overall[i]), Map.of("SPEED", OptionalDouble.of(overall[i]),
                    "SHOOTING", OptionalDouble.of(7.0))));
        }
        return games;
    }

    @Nested
    class Levels {

        @Test
        void aLevelIsReachedAtItsThreshold() {
            MatchesBadge matches = new MatchesBadge();
            assertThat(matches.level(record(games(9)))).isZero();
            assertThat(matches.level(record(games(10)))).isEqualTo(1);
            assertThat(matches.level(record(games(25)))).isEqualTo(2);
            assertThat(matches.level(record(games(100)))).isEqualTo(4);
            assertThat(matches.goal(25)).isEqualTo("Jouer 25 matchs");
        }

        @Test
        void aBadgeWithOneLevelIsZeroOrOne() {
            assertThat(new FirstMatchBadge().level(record(List.of()))).isZero();
            assertThat(new FirstMatchBadge().level(record(games(1)))).isEqualTo(1);
        }
    }

    @Nested
    class Regularity {

        @Test
        void loyalTakesFourWeeksInARow() {
            List<PlayerRecord.Game> three = games(3);
            assertThat(new LoyalBadge().level(record(three))).isZero();
            assertThat(new LoyalBadge().level(record(games(4)))).isEqualTo(1);
            // Two matches in a week count once; a week without breaks the run.
            List<PlayerRecord.Game> gap = new ArrayList<>(games(3));
            gap.add(at(game(0), START.plus(1, ChronoUnit.DAYS), "x"));
            gap.add(game(4));
            assertThat(new LoyalBadge().level(record(gap))).isZero();
        }

        @Test
        void weeksRunMondayToSundayInParis() {
            // Sunday 23:30 in Paris is Sunday there, though Sunday 22:30 UTC: the same week as Monday.
            Instant sundayNight = LocalDateTime.of(2026, 9, 13, 23, 30).atZone(PlayerRecord.ZONE).toInstant();
            List<PlayerRecord.Game> games = List.of(game(0), at(game(0), sundayNight, "x"), game(2), game(3));
            assertThat(new LoyalBadge().level(record(games))).isZero();
        }

        @Test
        void globeTrotterCountsPlacesCaseAside() {
            List<PlayerRecord.Game> games = List.of(at(game(0), START, "Le Five"), at(game(1), START, "le five "),
                    at(game(2), START, "Urban"), at(game(3), START, null));
            assertThat(new GlobeTrotterBadge().level(record(games))).isZero();
            List<PlayerRecord.Game> three = new ArrayList<>(games);
            three.add(at(game(4), START, "Soccer Park"));
            assertThat(new GlobeTrotterBadge().level(record(three))).isEqualTo(1);
            assertThat(new GlobeTrotterBadge().atout()).isEqualTo("GLOBE_TROTTER");
        }
    }

    @Nested
    class Performance {

        @Test
        void goalsAddUpAndAHatTrickIsInOneMatch() {
            List<PlayerRecord.Game> games = new ArrayList<>();
            for (int i = 0; i < 5; i++) {
                games.add(with(game(i), 2, 0));
            }
            PlayerRecord tenGoals = record(games);
            assertThat(new FirstGoalBadge().level(tenGoals)).isEqualTo(1);
            assertThat(new GoalsBadge().level(tenGoals)).isEqualTo(1);
            assertThat(new GoalsBadge().measure(tenGoals)).isEqualTo(10);
            assertThat(new HatTrickBadge().level(tenGoals)).isZero();
            games.add(with(game(5), 3, 0));
            assertThat(new HatTrickBadge().level(record(games))).isEqualTo(1);
        }

        @Test
        void thePlaymakerGivesFiveAssistsInOneMatch() {
            assertThat(new PlaymakerBadge().level(record(List.of(with(game(0), 0, 4), with(game(1), 0, 4)))))
                    .isZero();
            assertThat(new PlaymakerBadge().level(record(List.of(with(game(0), 0, 5))))).isEqualTo(1);
        }

        @Test
        void aDrawBreaksTheWinStreak() {
            List<PlayerRecord.Game> games = new ArrayList<>(games(4));
            games.add(result(game(4), MatchResult.DRAW, 2, 2));
            games.addAll(List.of(game(5), game(6)));
            assertThat(new WinStreakBadge().measure(record(games))).isEqualTo(4);
            assertThat(new WinStreakBadge().level(record(games))).isEqualTo(1);
        }

        @Test
        void aCleanSheetConcedesNothing() {
            assertThat(new CleanSheetBadge().level(record(games(3)))).isZero();
            assertThat(new CleanSheetBadge().level(record(List.of(result(game(0), MatchResult.DRAW, 0, 0)))))
                    .isEqualTo(1);
        }
    }

    @Nested
    class Recognition {

        @Test
        void manOfTheMatchCountsAndTwiceInARow() {
            List<PlayerRecord.Game> games = List.of(motm(game(0)), game(1), motm(game(2)));
            assertThat(new ManOfTheMatchBadge().level(record(games))).isEqualTo(1);
            assertThat(new ManOfTheMatchBadge().goal(1)).isEqualTo("Être élu homme du match");
            assertThat(new BackToBackBadge().level(record(games))).isZero();
            assertThat(new BackToBackBadge().level(record(List.of(game(0), motm(game(1)), motm(game(2))))))
                    .isEqualTo(1);
        }

        @Test
        void wellKnownTakesTwentyRaters() {
            assertThat(new WellKnownBadge().level(new PlayerRecord(List.of(), 19, 0, List.of(), List.of(), NOW)))
                    .isZero();
            assertThat(new WellKnownBadge().level(new PlayerRecord(List.of(), 20, 0, List.of(), List.of(), NOW)))
                    .isEqualTo(1);
        }
    }

    @Nested
    class Progression {

        @Test
        void theGainComparesTheLastThreeMatchesWithTheFirstThree() {
            // First three: 6.0 on average; last three: 6.5.
            PlayerRecord record = record(rated(6.0, 5.8, 6.2, 9.0, 6.4, 6.5, 6.6));
            assertThat(new ProgressBadge().measure(record)).isEqualTo(5);
            assertThat(new ProgressBadge().level(record)).isEqualTo(1);
            assertThat(new ProgressBadge().goal(5))
                    .isEqualTo("+0,5 de note globale entre tes 3 premiers et tes 3 derniers matchs notés");
        }

        @Test
        void itTakesSixRatedMatchesAndADropGivesNothing() {
            assertThat(new ProgressBadge().measure(record(rated(5, 5, 5, 9, 9)))).isZero();
            assertThat(new ProgressBadge().measure(record(rated(8, 8, 8, 6, 6, 6)))).isZero();
        }

        @Test
        void justUnderTheThresholdIsNotYetThere() {
            assertThat(new ProgressBadge().level(record(rated(6, 6, 6, 6.49, 6.49, 6.49)))).isZero();
            assertThat(new ProgressBadge().level(record(rated(6, 6, 6, 8, 8, 8)))).isEqualTo(3);
        }

        @Test
        void hiddenRatingsAreSkipped() {
            List<PlayerRecord.Game> games = new ArrayList<>(rated(6, 6, 6, 6.5, 6.5));
            games.add(3, game(10));
            games.add(rated(6.5).getFirst());
            assertThat(new ProgressBadge().measure(record(games))).isEqualTo(5);
        }

        @Test
        void hardWorkIsPlusOneInACategory() {
            assertThat(new HardWorkBadge().level(record(rated(5, 5, 5, 5.9, 5.9, 5.9)))).isZero();
            assertThat(new HardWorkBadge().level(record(rated(5, 5, 5, 6, 6, 6)))).isEqualTo(1);
        }

        @Test
        void theWeakSpotIsTheLowestCategoryAtFirst() {
            // SPEED starts at 5 and SHOOTING at 7: SPEED is the weak spot.
            assertThat(new WeakSpotBadge().level(record(rated(5, 5, 5, 5.5, 5.5, 5.5)))).isEqualTo(1);
            // SPEED starts at 8: SHOOTING (7, flat) is the weak spot.
            assertThat(new WeakSpotBadge().level(record(rated(8, 8, 8, 9, 9, 9)))).isZero();
        }

        @Test
        void lucidGetsCloserToTheOthersView() {
            assertThat(new LucidBadge().level(new PlayerRecord(List.of(), 0, 0, List.of(1.5), List.of(), NOW)))
                    .isZero();
            assertThat(new LucidBadge().level(new PlayerRecord(List.of(), 0, 0, List.of(1.5, 1.1), List.of(), NOW)))
                    .isZero();
            assertThat(new LucidBadge().level(new PlayerRecord(List.of(), 0, 0, List.of(1.5, 1.2, 1.0), List.of(),
                    NOW))).isEqualTo(1);
        }
    }

    @Nested
    class Collective {

        @Test
        void teammateCountsRatedMatches() {
            assertThat(new TeammateBadge().level(new PlayerRecord(List.of(), 0, 25, List.of(), List.of(), NOW)))
                    .isEqualTo(2);
        }

        @Test
        void theCaptainNeedsTwentyVerifiedMatchesAndTheArmband() {
            PlayerRecord member = new PlayerRecord(List.of(), 0, 0, List.of(),
                    List.of(new PlayerRecord.Team(false, START, 30)), NOW);
            PlayerRecord young = new PlayerRecord(List.of(), 0, 0, List.of(),
                    List.of(new PlayerRecord.Team(true, START, 19)), NOW);
            PlayerRecord captain = new PlayerRecord(List.of(), 0, 0, List.of(),
                    List.of(new PlayerRecord.Team(true, START, 20)), NOW);
            assertThat(new CaptainBadge().level(member)).isZero();
            assertThat(new CaptainBadge().level(young)).isZero();
            assertThat(new CaptainBadge().level(captain)).isEqualTo(1);
        }

        @Test
        void inseparableIsSixMonthsInTheSameTeam() {
            Instant joined = Instant.parse("2026-06-14T10:00:00Z");
            assertThat(new InseparableBadge().level(new PlayerRecord(List.of(), 0, 0, List.of(),
                    List.of(new PlayerRecord.Team(false, joined, 0)), NOW))).isEqualTo(1);
            assertThat(new InseparableBadge().level(new PlayerRecord(List.of(), 0, 0, List.of(),
                    List.of(new PlayerRecord.Team(false, joined.plus(1, ChronoUnit.DAYS), 0)), NOW))).isZero();
        }
    }

    @Nested
    class Secret {

        @Test
        void newYearIsTheFirstOfJanuaryInParis() {
            // 31 December 23:30 UTC is already 1 January in Paris.
            Instant parisNewYear = Instant.parse("2026-12-31T23:30:00Z");
            assertThat(new NewYearBadge().level(record(List.of(at(game(0), parisNewYear, "x"))))).isEqualTo(1);
            assertThat(new NewYearBadge().level(record(List.of(at(game(0), Instant.parse("2026-12-31T22:30:00Z"),
                    "x"))))).isZero();
            assertThat(new NewYearBadge().secret()).isTrue();
        }

        @Test
        void tenTenIsADrawAtTen() {
            assertThat(new TenTenBadge().level(record(List.of(result(game(0), MatchResult.DRAW, 10, 10)))))
                    .isEqualTo(1);
            assertThat(new TenTenBadge().level(record(List.of(result(game(0), MatchResult.WIN, 11, 10))))).isZero();
        }
    }
}
