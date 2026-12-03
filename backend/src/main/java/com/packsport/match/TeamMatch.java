package com.packsport.match;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

/**
 * A match between two teams, set up before it is played (US-53): what the team module gives the
 * match module when a challenge is accepted. The match keeps its own copy of the line-ups.
 *
 * @param centerId  a center of the list (#89), or null for the free-text location
 * @param createdBy the member who sent the challenge
 */
public record TeamMatch(
        String sportCode,
        Instant playedAt,
        String location,
        UUID centerId,
        int playersPerSide,
        UUID createdBy,
        Side sideA,
        Side sideB) {

    /**
     * One side, from one team.
     *
     * @param name       the side's name, at most {@link MatchScheduler#SIDE_NAME_MAX_LENGTH} characters
     * @param playerIds  the team's members who play, guests included; may be fewer than the format
     *                   before kickoff
     * @param referentId the member who manages the side (line-up, score, stats); never a guest
     */
    public record Side(UUID teamId, String name, List<UUID> playerIds, UUID referentId) {

        public Side {
            playerIds = List.copyOf(playerIds);
        }
    }
}
