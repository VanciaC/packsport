package com.packsport.match.internal.web;

import com.packsport.sport.Side;
import jakarta.validation.constraints.NotNull;

/** Body of PUT /api/matches/{id}/invitations/{playerId}: the side the friend is invited to (US-54). */
record InviteToMatchRequest(@NotNull Side side) {
}
