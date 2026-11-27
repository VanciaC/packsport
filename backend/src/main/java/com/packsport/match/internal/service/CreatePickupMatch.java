package com.packsport.match.internal.service;

import com.packsport.match.internal.model.Lineup;

import java.time.Instant;

/**
 * Input for creating a pickup match (US-19).
 *
 * @param playersPerSide null to use the sport's default format
 * @param maxSubstitutes null to use the sport's default
 */
public record CreatePickupMatch(
        String sportCode,
        Instant playedAt,
        String location,
        Integer playersPerSide,
        Integer maxSubstitutes,
        Lineup sideA,
        Lineup sideB) {
}
