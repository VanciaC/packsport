package com.packsport.sport;

import java.util.List;

/**
 * Read-only configuration of a sport, exposed to other modules and to the apps
 * so they can build their screens from data (spec §7.11).
 *
 * @param playersPerSide default format, one of {@code formats}
 * @param formats          allowed players per side, smallest first (US-13)
 * @param seasonStartMonth month (1-12) whose 1st day starts a season (RG-18)
 * @param positions        the positions a player can pick as favourite (US-03), in display order
 */
public record SportConfig(
        String code,
        String name,
        int playersPerSide,
        int maxSubstitutes,
        List<Integer> formats,
        int seasonStartMonth,
        List<Category> ratingCategories,
        List<Stat> stats,
        List<Position> positions) {

    public SportConfig {
        formats = List.copyOf(formats);
        ratingCategories = List.copyOf(ratingCategories);
        stats = List.copyOf(stats);
        positions = List.copyOf(positions);
    }

    /** True if players of this sport can pick this position (US-03). */
    public boolean hasPosition(String code) {
        return positions.stream().anyMatch(position -> position.code().equals(code));
    }

    /** True if a match of this sport can be played with this many players per side (US-13). */
    public boolean allowsFormat(int playersPerSide) {
        return formats.contains(playersPerSide);
    }

    /** Categories drawn on the radar chart, in display order. */
    public List<Category> radarCategories() {
        return ratingCategories.stream().filter(Category::inRadar).toList();
    }

    public record Category(String code, String name, boolean inRadar) {
    }

    public record Stat(String code, String name) {
    }

    public record Position(String code, String name) {
    }
}
