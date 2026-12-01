package com.packsport.rating.internal.service;

import com.packsport.player.PlayerProfile;
import com.packsport.sport.Side;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * The man-of-the-match vote of one match, as one player sees it (US-25).
 *
 * @param open       true while players can vote (the ratings' window)
 * @param winner     the winning side, or null after a draw (everyone is a candidate)
 * @param myVote     the player the viewer voted for, or null
 * @param candidates who the viewer can vote for: the winning side's players, or everyone after a
 *                   draw, never the viewer
 * @param leaders    the men of the match so far: the most voted, all of them on a tie; empty
 *                   without votes
 */
public record ManOfTheMatchBallot(
        UUID matchId,
        boolean open,
        Instant closesAt,
        Side winner,
        UUID myVote,
        List<Candidate> candidates,
        List<UUID> leaders) {

    public ManOfTheMatchBallot {
        candidates = List.copyOf(candidates);
        leaders = List.copyOf(leaders);
    }

    /** @param stats the candidate's stats in this match (goals, assists), empty if not entered */
    public record Candidate(PlayerProfile player, Side side, Map<String, Integer> stats, int votes) {
    }
}
