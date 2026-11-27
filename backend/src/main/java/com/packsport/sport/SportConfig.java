package com.packsport.sport;

import java.util.List;

/**
 * Read-only configuration of a sport, exposed to other modules and to the apps
 * so they can build their screens from data (spec §7.11).
 */
public record SportConfig(
        String code,
        String name,
        int playersPerSide,
        int maxSubstitutes,
        List<Category> ratingCategories,
        List<Stat> stats) {

    public SportConfig {
        ratingCategories = List.copyOf(ratingCategories);
        stats = List.copyOf(stats);
    }

    /** Categories drawn on the radar chart, in display order. */
    public List<Category> radarCategories() {
        return ratingCategories.stream().filter(Category::inRadar).toList();
    }

    public record Category(String code, String name, boolean inRadar) {
    }

    public record Stat(String code, String name) {
    }
}
