package com.packsport.match.internal.service;

import java.time.Instant;
import java.util.UUID;

/**
 * Input for creating a pickup match (US-19).
 *
 * @param location       free text; ignored when {@code centerId} is set
 * @param centerId       a center of the list (#89), or null
 * @param playersPerSide null to use the sport's default format
 * @param maxSubstitutes null to use the sport's default
 * @param createdBy      the player creating the match, who manages the sides without a referent:
 *                       the logged-in player
 */
public record CreatePickupMatch(
        String sportCode,
        Instant playedAt,
        String location,
        UUID centerId,
        Integer playersPerSide,
        Integer maxSubstitutes,
        UUID createdBy,
        SideEntry sideA,
        SideEntry sideB) {
}
