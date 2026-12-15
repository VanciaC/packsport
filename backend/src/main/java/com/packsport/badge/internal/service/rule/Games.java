package com.packsport.badge.internal.service.rule;

import com.packsport.match.MatchResult;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.TemporalAdjusters;
import java.util.List;
import java.util.Map;
import java.util.OptionalDouble;
import java.util.UUID;
import java.util.function.Function;
import java.util.function.Predicate;
import java.util.stream.Collectors;

/** What several badges read in a player's matches. */
final class Games {

    private Games() {
    }

    /** When a match was played, in Paris time. */
    static LocalDateTime local(PlayerRecord.Game game) {
        return game.playedAt().atZone(PlayerRecord.ZONE).toLocalDateTime();
    }

    /** The Monday of the match's week, Monday to Sunday in Paris. */
    static LocalDate week(PlayerRecord.Game game) {
        return local(game).toLocalDate().with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
    }

    /** The longest run of matches in a row that pass the test. */
    static int longestRun(List<PlayerRecord.Game> games, Predicate<PlayerRecord.Game> test) {
        int best = 0;
        int run = 0;
        for (PlayerRecord.Game game : games) {
            run = test.test(game) ? run + 1 : 0;
            best = Math.max(best, run);
        }
        return best;
    }

    /** The longest run of weeks in a row with a match. */
    static int longestWeekRun(List<PlayerRecord.Game> games) {
        List<LocalDate> mondays = games.stream().map(Games::week).distinct().sorted().toList();
        int best = 0;
        int run = 0;
        for (int i = 0; i < mondays.size(); i++) {
            run = i > 0 && mondays.get(i - 1).plusWeeks(1).equals(mondays.get(i)) ? run + 1 : 1;
            best = Math.max(best, run);
        }
        return best;
    }

    /** How many matches pass the test. */
    static int count(PlayerRecord record, Predicate<PlayerRecord.Game> test) {
        return (int) record.games().stream().filter(test).count();
    }

    /** How many matches the player was rated at least this much in; a hidden rating counts in none. */
    static int countRated(PlayerRecord record, double rating) {
        return (int) overall(record).stream().filter(value -> tenths(value) >= tenths(rating)).count();
    }

    /** Every teammate, with how many matches they played on the player's side. */
    static Map<UUID, Long> teammates(PlayerRecord record) {
        return record.games().stream()
                .flatMap(game -> game.teammates().stream())
                .collect(Collectors.groupingBy(Function.identity(), Collectors.counting()));
    }

    static boolean won(PlayerRecord.Game game) {
        return game.result() == MatchResult.WIN;
    }

    /** The overall ratings of the rated matches, in order. */
    static List<Double> overall(PlayerRecord record) {
        return Progress.present(record.games().stream().map(PlayerRecord.Game::overall).toList());
    }

    /** The mean of the last values, or empty with fewer. */
    static OptionalDouble lastMean(List<Double> values, int count) {
        if (values.size() < count) {
            return OptionalDouble.empty();
        }
        return values.subList(values.size() - count, values.size()).stream().mapToDouble(Double::doubleValue)
                .average();
    }

    /** Tenths of a value, rounded down with a hair of tolerance: 7.5 stays 75. */
    static int tenths(double value) {
        return (int) Math.floor(value * 10 + 1e-9);
    }
}
