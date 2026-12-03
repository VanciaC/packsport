package com.packsport.team.internal.service;

import java.time.Instant;
import java.util.UUID;

/**
 * Input for challenging another team (US-53).
 *
 * @param teamId         the challenging team, which the sender belongs to
 * @param sentBy         the logged-in player
 * @param opponentId     the challenged team
 * @param location       free text, null or blank for none; ignored when {@code centerId} is set
 * @param centerId       a center of the list (#89), or null
 * @param playersPerSide null for the sport's default format
 */
public record SendChallenge(UUID teamId, UUID sentBy, UUID opponentId, Instant playedAt, String location,
        UUID centerId, Integer playersPerSide) {
}
