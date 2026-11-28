package com.packsport.match.internal.service;

import java.time.Instant;
import java.util.UUID;

/**
 * Input for creating a pickup match (US-19).
 *
 * @param playersPerSide null to use the sport's default format
 * @param maxSubstitutes null to use the sport's default
 * @param createdBy      the player creating the match, who manages the sides without a referent;
 *                       replaced by the logged-in player once authentication exists (#15)
 */
public record CreatePickupMatch(
        String sportCode,
        Instant playedAt,
        String location,
        Integer playersPerSide,
        Integer maxSubstitutes,
        UUID createdBy,
        SideEntry sideA,
        SideEntry sideB) {
}
