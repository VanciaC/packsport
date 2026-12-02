package com.packsport.sport;

import java.util.List;
import java.util.Optional;

/**
 * Read-only configuration of a sport, exposed to other modules and to the apps
 * so they can build their screens from data (spec §7.11).
 *
 * @param playersPerSide default format, one of {@code formats}
 * @param formats          allowed players per side, smallest first (US-13)
 * @param seasonStartMonth month (1-12) whose 1st day starts a season (RG-18)
 * @param positions        the positions a player can pick as favourite (US-03), in display order
 * @param atouts           the atouts a card can show (US-56), in display order
 * @param teamRatingCategories the collective criteria a side is rated on after a match (US-55), in display order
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
        List<Position> positions,
        List<Atout> atouts,
        List<TeamCategory> teamRatingCategories) {

    public SportConfig {
        formats = List.copyOf(formats);
        ratingCategories = List.copyOf(ratingCategories);
        stats = List.copyOf(stats);
        positions = List.copyOf(positions);
        atouts = List.copyOf(atouts);
        teamRatingCategories = List.copyOf(teamRatingCategories);
    }

    /** The atout with this code, if the sport has it (US-56). */
    public Optional<Atout> atout(String code) {
        return atouts.stream().filter(atout -> atout.code().equals(code)).findFirst();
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

    /** A collective criterion, e.g. cohesion (US-55). */
    public record TeamCategory(String code, String name) {
    }

    public record Stat(String code, String name) {
    }

    public record Position(String code, String name) {
    }

    /**
     * @param title        what the card shows, e.g. "Le mur"
     * @param positionCode the position it suits, or null; never a restriction
     * @param starter      open to every player from the start; the others are unlocked by achievements
     */
    public record Atout(String code, String title, String positionCode, boolean starter) {
    }
}
