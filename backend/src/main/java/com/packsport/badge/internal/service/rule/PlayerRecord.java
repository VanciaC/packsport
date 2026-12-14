package com.packsport.badge.internal.service.rule;

import com.packsport.match.MatchResult;

import java.time.Instant;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.OptionalDouble;
import java.util.UUID;

/**
 * Everything the badges read about a player in a sport (#56), gathered once: each rule is a pure
 * function of it, so it is tested without a database.
 *
 * @param games          the validated matches the player played, oldest first
 * @param distinctRaters players who rated them
 * @param ratedMatches   matches in which they rated teammates
 * @param selfGaps       each self-assessment's mean distance to the others' view today, oldest first
 * @param teams          the teams they are in
 */
public record PlayerRecord(List<Game> games, int distinctRaters, int ratedMatches, List<Double> selfGaps,
        List<Team> teams, Instant now) {

    /** Dates are read in the players' time zone: a match at 23:30 on 31 December is on the 31st. */
    public static final ZoneId ZONE = ZoneId.of("Europe/Paris");

    public PlayerRecord {
        games = List.copyOf(games);
        selfGaps = List.copyOf(selfGaps);
        teams = List.copyOf(teams);
    }

    /**
     * A validated match, from the player's side.
     *
     * @param location   the place as written on the match, or null
     * @param overall    the player's own overall rating in it, empty while hidden or not rated
     * @param categories their radar categories in it, by code
     */
    public record Game(UUID matchId, Instant playedAt, String location, int goalsFor, int goalsAgainst,
            MatchResult result, int goals, int assists, boolean manOfTheMatch, OptionalDouble overall,
            Map<String, OptionalDouble> categories) {

        public Game {
            categories = Map.copyOf(categories);
        }
    }

    /**
     * @param captain         the player wears the armband
     * @param verifiedMatches the team's matches that count in its record
     */
    public record Team(boolean captain, Instant joinedAt, int verifiedMatches) {
    }
}
