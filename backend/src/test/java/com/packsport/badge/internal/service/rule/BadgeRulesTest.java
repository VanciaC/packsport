package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import com.packsport.match.MatchResult;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.OptionalDouble;
import java.util.UUID;
import java.util.function.UnaryOperator;
import java.util.stream.Collectors;
import java.util.stream.IntStream;

import static org.assertj.core.api.Assertions.assertThat;

/** The badges of the catalogue (spec §5, #56), each on a history written by hand. */
class BadgeRulesTest {

    private static final Instant NOW = Instant.parse("2026-12-14T12:00:00Z");
    /** A Monday, 20:00 in Paris. */
    private static final Instant START = Instant.parse("2026-09-07T18:00:00Z");
    private static final UUID MATE = UUID.randomUUID();

    /** A match won 3-1 a week after the previous one, at the same place, nothing else. */
    private record G(Instant at, String place, int goalsFor, int goalsAgainst, MatchResult result, int goals,
            int assists, boolean motm, OptionalDouble overall, Map<String, OptionalDouble> categories,
            List<UUID> mates, boolean rated) {

        static G week(int week) {
            return new G(START.plus(7L * week, ChronoUnit.DAYS), "Le Five", 3, 1, MatchResult.WIN, 0, 0, false,
                    OptionalDouble.empty(), Map.of(), List.of(MATE), false);
        }

        G at(Instant instant) {
            return new G(instant, place, goalsFor, goalsAgainst, result, goals, assists, motm, overall, categories,
                    mates, rated);
        }

        G at(int year, int month, int day, int hour) {
            return at(LocalDateTime.of(year, month, day, hour, 0).atZone(PlayerRecord.ZONE).toInstant());
        }

        G place(String where) {
            return new G(at, where, goalsFor, goalsAgainst, result, goals, assists, motm, overall, categories, mates,
                    rated);
        }

        G score(int forUs, int against) {
            MatchResult ended = forUs > against ? MatchResult.WIN : forUs < against ? MatchResult.LOSS : MatchResult.DRAW;
            return new G(at, place, forUs, against, ended, goals, assists, motm, overall, categories, mates, rated);
        }

        G stats(int scored, int passes) {
            return new G(at, place, goalsFor, goalsAgainst, result, scored, passes, motm, overall, categories, mates,
                    rated);
        }

        G elected() {
            return new G(at, place, goalsFor, goalsAgainst, result, goals, assists, true, overall, categories, mates,
                    rated);
        }

        G rated(double value) {
            return new G(at, place, goalsFor, goalsAgainst, result, goals, assists, motm, OptionalDouble.of(value),
                    categories, mates, rated);
        }

        G category(String code, double value) {
            Map<String, OptionalDouble> all = new HashMap<>(categories);
            all.put(code, OptionalDouble.of(value));
            return new G(at, place, goalsFor, goalsAgainst, result, goals, assists, motm, overall, all, mates, rated);
        }

        G withMates(UUID... ids) {
            return new G(at, place, goalsFor, goalsAgainst, result, goals, assists, motm, overall, categories,
                    List.of(ids), rated);
        }

        G ratedTeammates() {
            return new G(at, place, goalsFor, goalsAgainst, result, goals, assists, motm, overall, categories, mates,
                    true);
        }

        PlayerRecord.Game game() {
            return new PlayerRecord.Game(UUID.randomUUID(), at, place, goalsFor, goalsAgainst, result, goals, assists,
                    motm, overall, categories, mates, rated);
        }
    }

    /** Weekly matches, the i-th changed by the function. */
    private static List<G> weeks(int count, java.util.function.BiFunction<Integer, G, G> change) {
        return IntStream.range(0, count).mapToObj(i -> change.apply(i, G.week(i))).toList();
    }

    private static List<G> weeks(int count) {
        return weeks(count, (i, g) -> g);
    }

    private static PlayerRecord record(List<G> games) {
        return new PlayerRecord(games.stream().map(G::game).toList(), 0, 0, List.of(), List.of(), 0, NOW);
    }

    private static PlayerRecord record(G... games) {
        return record(Arrays.asList(games));
    }

    /** Rated matches with these overall values, and SPEED the same, SHOOTING a flat 7. */
    private static PlayerRecord rated(double... values) {
        return record(IntStream.range(0, values.length)
                .mapToObj(i -> G.week(i).rated(values[i]).category("SPEED", values[i]).category("SHOOTING", 7))
                .toList());
    }

    private static PlayerRecord facts(UnaryOperator<PlayerRecord> change) {
        return change.apply(new PlayerRecord(List.of(), 0, 0, List.of(), List.of(), 0, NOW));
    }

    private static PlayerRecord with(int raters, int ratedMatches, List<Double> selfGaps, List<PlayerRecord.Team> teams,
            int friends) {
        return new PlayerRecord(List.of(), raters, ratedMatches, selfGaps, teams, friends, NOW);
    }

    private static List<BadgeRule> catalogue() {
        return List.of(new ProgressBadge(), new PeakBadge(), new HardWorkBadge(), new WeakSpotBadge(),
                new LucidBadge(), new AllRoundBadge(), new PersonalBestBadge(), new OnTheRiseBadge(),
                new BounceBackBadge(), new SteadyBadge(), new SelfAwareBadge(), new FirstMatchBadge(),
                new MatchesBadge(), new LoyalBadge(), new WeekStreakBadge(), new GlobeTrotterBadge(),
                new TravellerBadge(), new HomeGroundBadge(), new DoubleWeekBadge(), new WeekendBadge(),
                new EarlyBirdBadge(), new NightOwlBadge(), new VeteranBadge(), new FirstGoalBadge(), new GoalsBadge(),
                new AssistsBadge(), new HatTrickBadge(), new FestivalBadge(), new PlaymakerBadge(),
                new CompleteBadge(), new ScoringRunBadge(), new WinsBadge(), new WinStreakBadge(),
                new UnbeatenBadge(), new SteamrollerBadge(), new NarrowBadge(), new CleanSheetBadge(),
                new ManOfTheMatchBadge(), new BackToBackBadge(), new UnstoppableBadge(), new UnsungBadge(),
                new HeroInDefeatBadge(), new MasterclassBadge(), new WellKnownBadge(), new CelebrityBadge(),
                new RocketBadge(), new MagicianBadge(), new ConductorBadge(), new GunnerBadge(), new RockBadge(),
                new GlueBadge(), new TeammateBadge(), new DiligentBadge(), new RecruitBadge(), new ArmbandBadge(),
                new CaptainBadge(), new MultiTeamBadge(), new PillarBadge(), new InseparableBadge(),
                new ClubLifeBadge(), new DuoBadge(), new MixerBadge(), new NetworkBadge(), new NewYearBadge(),
                new ChristmasBadge(), new ValentineBadge(), new AprilFoolBadge(), new BastilleDayBadge(),
                new FridayThirteenBadge(), new TenTenBadge(), new NilNilBadge(), new OneManShowBadge(),
                new AnniversaryBadge(), new PaybackBadge(), new CoolHeadBadge(), new SundayBadge(),
                new NightCreatureBadge(), new NomadBadge(), new TriggerBadge(), new SwissKnifeBadge(),
                new WallBadge(), new FortressBadge(), new SteelNervesBadge(), new TerrorBadge(), new SafeBetBadge(),
                new VintageBadge(), new ChameleonBadge(), new RightHandBadge(), new LockerRoomBadge());
    }

    @Nested
    class Catalogue {

        @Test
        void atLeastTenBadgesInEachFamily() {
            Map<BadgeFamily, Long> byFamily = catalogue().stream()
                    .collect(Collectors.groupingBy(BadgeRule::family, Collectors.counting()));
            assertThat(byFamily).hasSize(6).allSatisfy((family, count) -> assertThat(count).isGreaterThanOrEqualTo(10));
        }

        @Test
        void codesAreUniqueAndBadgesWithLevelsHaveSixRisingOnes() {
            assertThat(catalogue()).extracting(BadgeRule::code).doesNotHaveDuplicates();
            catalogue().stream().filter(rule -> rule.thresholds().size() > 1).forEach(rule -> {
                assertThat(rule.thresholds()).as(rule.code()).hasSize(6).isSorted().doesNotHaveDuplicates();
            });
        }

        /** #307: they are written on the card, on one line of a phone. */
        @Test
        void titlesAreUniqueAndThoseWithLevelsFitOnACard() {
            assertThat(catalogue()).extracting(BadgeRule::title).doesNotHaveDuplicates();
            // Nor the same as an atout everyone starts with (V22), shown in the same list of titles.
            assertThat(catalogue()).extracting(rule -> "Le " + rule.title().toLowerCase())
                    .doesNotContain("Le dernier rempart", "Le mur", "Le métronome", "Le renard des surfaces",
                            "Le couteau suisse");
            assertThat(catalogue()).filteredOn(rule -> rule.thresholds().size() > 1)
                    .allSatisfy(rule -> assertThat(rule.title()).hasSizeLessThanOrEqualTo(20));
        }

        @Test
        void nothingIsUnlockedWithoutAMatch() {
            PlayerRecord empty = record();
            assertThat(catalogue()).allSatisfy(rule -> assertThat(rule.level(empty)).as(rule.code()).isZero());
        }

        @Test
        void sixBadgesUnlockAnAtout() {
            assertThat(catalogue()).filteredOn(rule -> rule.atout() != null).extracting(BadgeRule::atout)
                    .containsExactlyInAnyOrder("HARD_WORK", "LUCID", "LOYAL", "GLOBE_TROTTER", "PLAYMAKER",
                            "WELL_KNOWN");
        }
    }

    @Nested
    class Levels {

        @Test
        void aLevelIsReachedAtItsThresholdUpToLegend() {
            MatchesBadge matches = new MatchesBadge();
            assertThat(matches.level(record(weeks(9)))).isZero();
            assertThat(matches.level(record(weeks(10)))).isEqualTo(1);
            assertThat(matches.level(record(weeks(25)))).isEqualTo(2);
            assertThat(matches.level(record(weeks(500)))).isEqualTo(6);
            assertThat(matches.goal(25)).isEqualTo("Jouer 25 matchs");
        }
    }

    /** The badges with levels that count matches of one kind. */
    @Nested
    class CountedMatches {

        @Test
        void sundaysAndNightsAreReadInParisTime() {
            PlayerRecord record = record(G.week(0).at(2026, 9, 13, 20), G.week(1).at(2026, 9, 14, 21),
                    G.week(2).at(2026, 9, 20, 22));
            assertThat(new SundayBadge().measure(record)).isEqualTo(2);
            assertThat(new NightCreatureBadge().measure(record)).isEqualTo(2);
            // 22:30 UTC on Saturday is Sunday 00:30 in Paris.
            assertThat(new SundayBadge().measure(record(G.week(0).at(Instant.parse("2026-09-12T22:30:00Z"))))).isOne();
        }

        @Test
        void places() {
            assertThat(new NomadBadge().level(record(weeks(5, (i, g) -> g.place("Centre " + i))))).isOne();
            assertThat(new NomadBadge().level(record(weeks(5)))).isZero();
        }

        @Test
        void goalsAndAssists() {
            PlayerRecord record = record(G.week(0).stats(2, 0), G.week(1).stats(1, 1), G.week(2).stats(3, 2),
                    G.week(3).stats(0, 4));
            assertThat(new TriggerBadge().measure(record)).isEqualTo(2);
            assertThat(new SwissKnifeBadge().measure(record)).isEqualTo(2);
        }

        @Test
        void scores() {
            PlayerRecord record = record(G.week(0).score(1, 0), G.week(1).score(4, 1), G.week(2).score(0, 0),
                    G.week(3).score(0, 3), G.week(4).score(3, 1));
            assertThat(new WallBadge().measure(record)).isEqualTo(2);
            assertThat(new SteelNervesBadge().measure(record)).isEqualTo(1);
            assertThat(new TerrorBadge().measure(record)).isEqualTo(1);
            assertThat(new FortressBadge().measure(record)).isEqualTo(3);
        }

        @Test
        void ratingsFromSevenAndFromEight() {
            PlayerRecord record = rated(6.99, 7, 7.9, 8, 9);
            assertThat(new SafeBetBadge().measure(record)).isEqualTo(4);
            assertThat(new VintageBadge().measure(record)).isEqualTo(2);
            assertThat(new SafeBetBadge().measure(record(weeks(5)))).isZero();
        }

        @Test
        void teammates() {
            PlayerRecord record = record(weeks(15, (i, g) -> i < 9 ? g.withMates(MATE, UUID.randomUUID()) : g));
            assertThat(new ChameleonBadge().measure(record)).isEqualTo(10);
            assertThat(new ChameleonBadge().level(record)).isOne();
            assertThat(new RightHandBadge().measure(record)).isEqualTo(15);
            assertThat(new RightHandBadge().level(record)).isOne();
        }

        @Test
        void selfAssessmentsAndTeams() {
            assertThat(new CoolHeadBadge().level(with(0, 0, List.of(1.0, 1.0, 1.0, 1.0, 1.0), List.of(), 0))).isOne();
            PlayerRecord inTeams = with(0, 0, List.of(), List.of(new PlayerRecord.Team(false, START, 4),
                    new PlayerRecord.Team(true, START, 30)), 0);
            assertThat(new LockerRoomBadge().measure(inTeams)).isEqualTo(30);
            assertThat(new LockerRoomBadge().level(inTeams)).isEqualTo(2);
        }
    }

    @Nested
    class Progression {

        @Test
        void theGainComparesTheLastThreeMatchesWithTheFirstThree() {
            PlayerRecord record = rated(6.0, 5.8, 6.2, 9.0, 6.4, 6.5, 6.6);
            assertThat(new ProgressBadge().measure(record)).isEqualTo(5);
            assertThat(new ProgressBadge().level(record)).isEqualTo(1);
            assertThat(new ProgressBadge().goal(5))
                    .isEqualTo("+0,5 de note globale entre tes 3 premiers et tes 3 derniers matchs notés");
            assertThat(new ProgressBadge().measure(rated(5, 5, 5, 9, 9))).isZero();
            assertThat(new ProgressBadge().measure(rated(8, 8, 8, 6, 6, 6))).isZero();
            assertThat(new ProgressBadge().level(rated(6, 6, 6, 6.49, 6.49, 6.49))).isZero();
            assertThat(new ProgressBadge().level(rated(4, 4, 4, 8, 8, 8))).isEqualTo(6);
        }

        @Test
        void hiddenRatingsAreSkipped() {
            List<G> games = new ArrayList<>(List.of(G.week(0).rated(6), G.week(1).rated(6), G.week(2).rated(6),
                    G.week(3), G.week(4).rated(6.5), G.week(5).rated(6.5), G.week(6).rated(6.5)));
            assertThat(new ProgressBadge().measure(record(games))).isEqualTo(5);
        }

        @Test
        void thePeakIsTheMeanOfTheLastThree() {
            assertThat(new PeakBadge().measure(rated(5, 7, 7.5, 8))).isEqualTo(75);
            assertThat(new PeakBadge().level(rated(5, 7, 7.5, 8))).isEqualTo(4);
            assertThat(new PeakBadge().goal(75)).isEqualTo("Une moyenne de 7,5 sur tes 3 derniers matchs notés");
            assertThat(new PeakBadge().level(rated(9, 9))).isZero();
        }

        @Test
        void categories() {
            assertThat(new HardWorkBadge().level(rated(5, 5, 5, 5.9, 5.9, 5.9))).isZero();
            assertThat(new HardWorkBadge().level(rated(5, 5, 5, 6, 6, 6))).isEqualTo(1);
            // SPEED starts at 5, under SHOOTING's 7: SPEED is the weak spot.
            assertThat(new WeakSpotBadge().level(rated(5, 5, 5, 5.5, 5.5, 5.5))).isEqualTo(1);
            assertThat(new WeakSpotBadge().level(rated(8, 8, 8, 9, 9, 9))).isZero();
        }

        @Test
        void allRoundNeedsEveryCategoryUp() {
            List<G> up = IntStream.range(0, 6).mapToObj(i -> G.week(i).category("SPEED", 5 + i)
                    .category("SHOOTING", 5 + i).category("PASSING", 5 + i)).toList();
            assertThat(new AllRoundBadge().level(record(up))).isEqualTo(1);
            // SHOOTING stays flat at 7.
            assertThat(new AllRoundBadge().level(rated(5, 5, 5, 6, 6, 6))).isZero();
        }

        @Test
        void matchToMatch() {
            assertThat(new PersonalBestBadge().level(rated(6, 6, 6, 6, 6, 6.1))).isEqualTo(1);
            assertThat(new PersonalBestBadge().level(rated(6, 6, 6, 6, 7))).isZero();
            assertThat(new OnTheRiseBadge().level(rated(6, 5, 5.5, 6))).isEqualTo(1);
            assertThat(new OnTheRiseBadge().level(rated(6, 6.5, 6.5))).isZero();
            assertThat(new BounceBackBadge().level(rated(5, 6))).isEqualTo(1);
            assertThat(new BounceBackBadge().level(rated(5, 5.9))).isZero();
            assertThat(new SteadyBadge().level(rated(3, 6, 6.5, 6.2, 6.1, 6.4))).isEqualTo(1);
            assertThat(new SteadyBadge().level(rated(6, 6.6, 6, 6, 6))).isZero();
        }

        @Test
        void selfAssessments() {
            assertThat(new LucidBadge().level(with(0, 0, List.of(1.5), List.of(), 0))).isZero();
            assertThat(new LucidBadge().level(with(0, 0, List.of(1.5, 1.1), List.of(), 0))).isZero();
            assertThat(new LucidBadge().level(with(0, 0, List.of(1.5, 1.2, 1.0), List.of(), 0))).isEqualTo(1);
            assertThat(new SelfAwareBadge().level(with(0, 0, List.of(1.0, 1.0), List.of(), 0))).isZero();
            assertThat(new SelfAwareBadge().level(with(0, 0, List.of(1.0, 1.0, 1.0), List.of(), 0))).isEqualTo(1);
        }
    }

    @Nested
    class Regularity {

        @Test
        void weeksInARow() {
            assertThat(new LoyalBadge().level(record(weeks(3)))).isZero();
            assertThat(new LoyalBadge().level(record(weeks(4)))).isEqualTo(1);
            List<G> gap = new ArrayList<>(weeks(3));
            gap.add(G.week(4));
            assertThat(new LoyalBadge().level(record(gap))).isZero();
            assertThat(new WeekStreakBadge().measure(record(weeks(8)))).isEqualTo(8);
            assertThat(new WeekStreakBadge().level(record(weeks(8)))).isEqualTo(2);
        }

        @Test
        void weeksRunMondayToSundayInParis() {
            // Sunday 23:30 in Paris is still the first week.
            G sundayNight = G.week(0).at(2026, 9, 13, 23);
            assertThat(new LoyalBadge().level(record(G.week(0), sundayNight, G.week(2), G.week(3)))).isZero();
            assertThat(new DoubleWeekBadge().level(record(G.week(0), sundayNight))).isEqualTo(1);
            assertThat(new DoubleWeekBadge().level(record(weeks(5)))).isZero();
        }

        @Test
        void places() {
            List<G> games = List.of(G.week(0).place("Le Five"), G.week(1).place("le five "), G.week(2).place("Urban"),
                    G.week(3).place(null));
            assertThat(new GlobeTrotterBadge().level(record(games))).isZero();
            List<G> three = new ArrayList<>(games);
            three.add(G.week(4).place("Soccer Park"));
            assertThat(new GlobeTrotterBadge().level(record(three))).isEqualTo(1);
            assertThat(new TravellerBadge().level(record(three))).isZero();
            assertThat(new TravellerBadge().level(record(weeks(10, (i, g) -> g.place("Centre " + i))))).isEqualTo(1);
            assertThat(new HomeGroundBadge().level(record(weeks(10)))).isEqualTo(1);
            assertThat(new HomeGroundBadge().level(record(weeks(9)))).isZero();
        }

        @Test
        void daysAndHours() {
            // START is a Monday: Saturday is 5 days later.
            List<G> saturdays = weeks(10, (i, g) -> g.at(g.at().plus(5, ChronoUnit.DAYS)));
            assertThat(new WeekendBadge().level(record(saturdays))).isEqualTo(1);
            assertThat(new WeekendBadge().level(record(weeks(10)))).isZero();
            assertThat(new EarlyBirdBadge().level(record(G.week(0).at(2026, 10, 4, 9)))).isEqualTo(1);
            assertThat(new EarlyBirdBadge().level(record(G.week(0).at(2026, 10, 4, 10)))).isZero();
            assertThat(new NightOwlBadge().level(record(G.week(0).at(2026, 10, 4, 22)))).isEqualTo(1);
            assertThat(new NightOwlBadge().level(record(G.week(0).at(2026, 10, 4, 21)))).isZero();
        }

        @Test
        void aVeteranStillPlaysAYearLater() {
            assertThat(new VeteranBadge().level(record(G.week(0), G.week(0).at(START.plus(365, ChronoUnit.DAYS)))))
                    .isEqualTo(1);
            assertThat(new VeteranBadge().level(record(G.week(0), G.week(51)))).isZero();
        }
    }

    @Nested
    class Performance {

        @Test
        void goalsAndAssistsAddUp() {
            List<G> games = weeks(5, (i, g) -> g.stats(2, 2));
            assertThat(new FirstGoalBadge().level(record(games))).isEqualTo(1);
            assertThat(new GoalsBadge().measure(record(games))).isEqualTo(10);
            assertThat(new GoalsBadge().level(record(games))).isEqualTo(1);
            assertThat(new AssistsBadge().level(record(games))).isEqualTo(1);
            assertThat(new CompleteBadge().level(record(games))).isEqualTo(1);
            assertThat(new CompleteBadge().level(record(G.week(0).stats(2, 0), G.week(1).stats(0, 2)))).isZero();
        }

        @Test
        void inOneMatch() {
            assertThat(new HatTrickBadge().level(record(G.week(0).stats(2, 0)))).isZero();
            assertThat(new HatTrickBadge().level(record(G.week(0).stats(3, 0)))).isEqualTo(1);
            assertThat(new FestivalBadge().level(record(G.week(0).stats(4, 0)))).isZero();
            assertThat(new FestivalBadge().level(record(G.week(0).score(6, 1).stats(5, 0)))).isEqualTo(1);
            assertThat(new PlaymakerBadge().level(record(G.week(0).stats(0, 4), G.week(1).stats(0, 4)))).isZero();
            assertThat(new PlaymakerBadge().level(record(G.week(0).score(6, 1).stats(0, 5)))).isEqualTo(1);
        }

        @Test
        void scoringInARow() {
            assertThat(new ScoringRunBadge().level(record(weeks(3, (i, g) -> g.stats(1, 0))))).isEqualTo(1);
            assertThat(new ScoringRunBadge().level(record(G.week(0).stats(1, 0), G.week(1), G.week(2).stats(1, 0))))
                    .isZero();
        }

        @Test
        void winsAndRuns() {
            List<G> games = new ArrayList<>(weeks(4));
            games.add(G.week(4).score(2, 2));
            games.addAll(List.of(G.week(5), G.week(6)));
            assertThat(new WinsBadge().measure(record(games))).isEqualTo(6);
            assertThat(new WinsBadge().level(record(games))).isEqualTo(1);
            assertThat(new WinStreakBadge().measure(record(games))).isEqualTo(4);
            assertThat(new WinStreakBadge().level(record(games))).isEqualTo(1);
            assertThat(new UnbeatenBadge().level(record(weeks(10, (i, g) -> i % 2 == 0 ? g : g.score(1, 1)))))
                    .isEqualTo(1);
            assertThat(new UnbeatenBadge().level(record(weeks(10, (i, g) -> i == 5 ? g.score(0, 1) : g)))).isZero();
        }

        @Test
        void margins() {
            assertThat(new SteamrollerBadge().level(record(G.week(0).score(7, 2)))).isEqualTo(1);
            assertThat(new SteamrollerBadge().level(record(G.week(0).score(6, 2)))).isZero();
            assertThat(new NarrowBadge().level(record(G.week(0).score(2, 1)))).isEqualTo(1);
            assertThat(new NarrowBadge().level(record(G.week(0).score(3, 1)))).isZero();
            assertThat(new CleanSheetBadge().level(record(weeks(3)))).isZero();
            assertThat(new CleanSheetBadge().level(record(G.week(0).score(0, 0)))).isEqualTo(1);
        }
    }

    @Nested
    class Recognition {

        @Test
        void menOfTheMatch() {
            PlayerRecord twoApart = record(G.week(0).elected(), G.week(1), G.week(2).elected());
            assertThat(new ManOfTheMatchBadge().level(twoApart)).isEqualTo(1);
            assertThat(new ManOfTheMatchBadge().goal(1)).isEqualTo("Être élu homme du match");
            assertThat(new BackToBackBadge().level(twoApart)).isZero();
            assertThat(new BackToBackBadge().level(record(G.week(0).elected(), G.week(1).elected()))).isEqualTo(1);
            assertThat(new UnstoppableBadge().level(record(G.week(0).elected(), G.week(1).elected()))).isZero();
            assertThat(new UnstoppableBadge().level(record(weeks(3, (i, g) -> g.elected())))).isEqualTo(1);
        }

        @Test
        void howTheManOfTheMatchPlayed() {
            assertThat(new UnsungBadge().level(record(G.week(0).elected()))).isEqualTo(1);
            assertThat(new UnsungBadge().level(record(G.week(0).elected().stats(0, 1)))).isZero();
            assertThat(new HeroInDefeatBadge().level(record(G.week(0).elected().score(1, 3)))).isEqualTo(1);
            assertThat(new HeroInDefeatBadge().level(record(G.week(0).elected()))).isZero();
        }

        @Test
        void ratings() {
            assertThat(new MasterclassBadge().level(rated(9))).isEqualTo(1);
            assertThat(new MasterclassBadge().level(rated(8.9))).isZero();
            assertThat(new WellKnownBadge().level(with(19, 0, List.of(), List.of(), 0))).isZero();
            assertThat(new WellKnownBadge().level(with(20, 0, List.of(), List.of(), 0))).isEqualTo(1);
            assertThat(new CelebrityBadge().level(with(50, 0, List.of(), List.of(), 0))).isEqualTo(2);
        }

        @Test
        void aCategoryAtEightOverTheLastThreeMatches() {
            assertThat(new RocketBadge().level(rated(5, 8, 8, 8))).isEqualTo(1);
            assertThat(new RocketBadge().level(rated(8, 8, 8, 7.9))).isZero();
            assertThat(new RocketBadge().level(rated(9, 9))).isZero();
            // SHOOTING is a flat 7 in these matches.
            assertThat(new GunnerBadge().level(rated(9, 9, 9))).isZero();
            PlayerRecord defender = record(weeks(3, (i, g) -> g.category("DEFENDING", 8.5)));
            assertThat(new RockBadge().level(defender)).isEqualTo(1);
            assertThat(new MagicianBadge().level(defender)).isZero();
        }
    }

    @Nested
    class Collective {

        private static final Instant JOINED = Instant.parse("2026-06-14T10:00:00Z");

        @Test
        void rating() {
            assertThat(new TeammateBadge().level(with(0, 25, List.of(), List.of(), 0))).isEqualTo(2);
            assertThat(new DiligentBadge().level(record(weeks(10, (i, g) -> g.ratedTeammates())))).isEqualTo(1);
            assertThat(new DiligentBadge().level(record(weeks(10, (i, g) -> i == 4 ? g : g.ratedTeammates()))))
                    .isZero();
        }

        @Test
        void teams() {
            PlayerRecord.Team member = new PlayerRecord.Team(false, JOINED, 10);
            PlayerRecord.Team captain = new PlayerRecord.Team(true, JOINED, 20);
            assertThat(new RecruitBadge().level(with(0, 0, List.of(), List.of(member), 0))).isEqualTo(1);
            assertThat(new ArmbandBadge().level(with(0, 0, List.of(), List.of(member), 0))).isZero();
            assertThat(new CaptainBadge().level(with(0, 0, List.of(), List.of(member), 0))).isZero();
            assertThat(new CaptainBadge().level(with(0, 0, List.of(), List.of(captain), 0))).isEqualTo(1);
            assertThat(new CaptainBadge().level(with(0, 0, List.of(),
                    List.of(new PlayerRecord.Team(true, JOINED, 19)), 0))).isZero();
            assertThat(new PillarBadge().level(with(0, 0, List.of(), List.of(member), 0))).isEqualTo(1);
            assertThat(new MultiTeamBadge().level(with(0, 0, List.of(), List.of(member, member), 0))).isZero();
            assertThat(new MultiTeamBadge().level(with(0, 0, List.of(), List.of(member, member, member), 0)))
                    .isEqualTo(1);
        }

        @Test
        void timeInATeam() {
            assertThat(new InseparableBadge().level(with(0, 0, List.of(),
                    List.of(new PlayerRecord.Team(false, JOINED, 0)), 0))).isEqualTo(1);
            assertThat(new InseparableBadge().level(with(0, 0, List.of(),
                    List.of(new PlayerRecord.Team(false, JOINED.plus(1, ChronoUnit.DAYS), 0)), 0))).isZero();
            assertThat(new ClubLifeBadge().level(with(0, 0, List.of(),
                    List.of(new PlayerRecord.Team(false, Instant.parse("2024-12-01T10:00:00Z"), 0)), 0))).isEqualTo(1);
            assertThat(new ClubLifeBadge().level(with(0, 0, List.of(),
                    List.of(new PlayerRecord.Team(false, JOINED, 0)), 0))).isZero();
        }

        @Test
        void teammatesAndFriends() {
            assertThat(new DuoBadge().level(record(weeks(10)))).isEqualTo(1);
            assertThat(new DuoBadge().level(record(weeks(10, (i, g) -> i == 0 ? g.withMates() : g)))).isZero();
            assertThat(new MixerBadge().level(record(weeks(10, (i, g) -> g.withMates(UUID.randomUUID(),
                    UUID.randomUUID(), UUID.randomUUID()))))).isEqualTo(1);
            assertThat(new MixerBadge().level(record(weeks(29, (i, g) -> g.withMates(UUID.randomUUID()))))).isZero();
            assertThat(new NetworkBadge().level(with(0, 0, List.of(), List.of(), 10))).isEqualTo(2);
        }
    }

    @Nested
    class Secret {

        @Test
        void datesAreReadInParis() {
            // 31 December 23:30 UTC is already 1 January in Paris.
            assertThat(new NewYearBadge().level(record(G.week(0).at(Instant.parse("2026-12-31T23:30:00Z")))))
                    .isEqualTo(1);
            assertThat(new NewYearBadge().level(record(G.week(0).at(Instant.parse("2026-12-31T22:30:00Z")))))
                    .isZero();
            assertThat(new NewYearBadge().secret()).isTrue();
        }

        @Test
        void days() {
            assertThat(new ChristmasBadge().level(record(G.week(0).at(2026, 12, 25, 11)))).isEqualTo(1);
            assertThat(new ValentineBadge().level(record(G.week(0).at(2027, 2, 14, 19)))).isEqualTo(1);
            assertThat(new AprilFoolBadge().level(record(G.week(0).at(2027, 4, 1, 19)))).isEqualTo(1);
            assertThat(new BastilleDayBadge().level(record(G.week(0).at(2027, 7, 14, 19)))).isEqualTo(1);
            assertThat(new ChristmasBadge().level(record(G.week(0).at(2026, 12, 24, 19)))).isZero();
            // 13 November 2026 is a Friday, 13 October a Tuesday.
            assertThat(new FridayThirteenBadge().level(record(G.week(0).at(2026, 11, 13, 19)))).isEqualTo(1);
            assertThat(new FridayThirteenBadge().level(record(G.week(0).at(2026, 10, 13, 19)))).isZero();
        }

        @Test
        void scores() {
            assertThat(new TenTenBadge().level(record(G.week(0).score(10, 10)))).isEqualTo(1);
            assertThat(new TenTenBadge().level(record(G.week(0).score(11, 10)))).isZero();
            assertThat(new NilNilBadge().level(record(G.week(0).score(0, 0)))).isEqualTo(1);
            assertThat(new NilNilBadge().level(record(G.week(0).score(1, 1)))).isZero();
            assertThat(new OneManShowBadge().level(record(G.week(0).score(3, 1).stats(3, 0)))).isEqualTo(1);
            assertThat(new OneManShowBadge().level(record(G.week(0).score(4, 1).stats(3, 0)))).isZero();
            assertThat(new PaybackBadge().level(record(G.week(0).score(1, 3), G.week(1).score(3, 1)))).isEqualTo(1);
            assertThat(new PaybackBadge().level(record(G.week(0).score(1, 3), G.week(1).score(3, 2)))).isZero();
        }

        @Test
        void theAnniversaryOfTheFirstMatch() {
            assertThat(new AnniversaryBadge().level(record(G.week(0), G.week(0).at(START.plus(365,
                    ChronoUnit.DAYS))))).isEqualTo(1);
            assertThat(new AnniversaryBadge().level(record(G.week(0), G.week(1)))).isZero();
        }
    }
}
