package com.packsport.badge.internal.service.rule;

import java.util.List;
import java.util.OptionalDouble;
import java.util.Set;
import java.util.TreeSet;

/** The radar categories of a player's matches, for the progression badges. */
final class Categories {

    private Categories() {
    }

    /** Every category code seen in the player's matches, sorted for a stable reading. */
    static Set<String> codes(PlayerRecord record) {
        Set<String> codes = new TreeSet<>();
        record.games().forEach(game -> codes.addAll(game.categories().keySet()));
        return codes;
    }

    /** One category's values, in match order, hidden ones skipped. */
    static List<Double> values(PlayerRecord record, String code) {
        return Progress.present(record.games().stream()
                .map(game -> game.categories().getOrDefault(code, OptionalDouble.empty()))
                .toList());
    }
}
