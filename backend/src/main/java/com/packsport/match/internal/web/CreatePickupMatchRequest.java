package com.packsport.match.internal.web;

import com.packsport.match.internal.model.Match;
import com.packsport.match.internal.service.CreatePickupMatch;
import com.packsport.match.internal.service.SideEntry;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

/**
 * Request body for POST /api/matches. {@code playersPerSide} and {@code maxSubstitutes}
 * are optional and default to the sport's configuration. On each side, {@code playerIds}
 * lists existing players and {@code guestNames} creates guests for players without the app.
 * The logged-in player creates the match and manages the sides that have no
 * {@code referentId} (score and stats). {@code centerId} picks a center of the list (#89), and
 * then replaces {@code location}; without it, {@code location} is free text.
 */
record CreatePickupMatchRequest(
        @NotBlank String sportCode,
        @NotNull Instant playedAt,
        @Size(max = Match.LOCATION_MAX_LENGTH) String location,
        UUID centerId,
        @Positive Integer playersPerSide,
        @PositiveOrZero Integer maxSubstitutes,
        @NotNull @Valid SideRequest sideA,
        @NotNull @Valid SideRequest sideB) {

    record SideRequest(
            @Size(max = Match.SIDE_NAME_MAX_LENGTH) String name,
            List<@NotNull UUID> playerIds,
            List<@NotBlank String> guestNames,
            UUID referentId) {

        SideEntry toEntry() {
            return new SideEntry(name, playerIds, guestNames, referentId);
        }
    }

    CreatePickupMatch toCommand(UUID createdBy) {
        return new CreatePickupMatch(sportCode, playedAt, location, centerId, playersPerSide, maxSubstitutes, createdBy,
                sideA.toEntry(), sideB.toEntry());
    }
}
