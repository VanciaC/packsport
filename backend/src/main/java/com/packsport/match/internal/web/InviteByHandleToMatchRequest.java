package com.packsport.match.internal.web;

import com.packsport.sport.Side;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

/** Body of POST /api/matches/{id}/invitations: the full handle of the player invited ("Hugo#K7Q") and the side. */
record InviteByHandleToMatchRequest(@NotBlank String handle, @NotNull Side side) {
}
