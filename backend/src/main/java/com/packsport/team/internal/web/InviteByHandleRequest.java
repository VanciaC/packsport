package com.packsport.team.internal.web;

import jakarta.validation.constraints.NotBlank;

/** Body of POST /api/teams/{id}/invitations: the full handle of the player invited, "Hugo#K7Q". */
record InviteByHandleRequest(@NotBlank String handle) {
}
