package com.packsport.badge.internal.service.rule;

import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Where a player played. A center of the list gives the same label every time; free text counts
 * as written, case and spaces at the ends aside. A match without a place counts nowhere.
 */
final class Places {

    private Places() {
    }

    private static Map<String, Long> counts(PlayerRecord record) {
        return record.games().stream()
                .map(PlayerRecord.Game::location)
                .filter(Objects::nonNull)
                .map(location -> location.strip().toLowerCase(Locale.ROOT))
                .filter(location -> !location.isEmpty())
                .collect(Collectors.groupingBy(Function.identity(), Collectors.counting()));
    }

    static int distinct(PlayerRecord record) {
        return counts(record).size();
    }

    static long mostAtOne(PlayerRecord record) {
        return counts(record).values().stream().mapToLong(Long::longValue).max().orElse(0);
    }
}
