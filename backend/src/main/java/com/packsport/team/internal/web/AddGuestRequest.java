package com.packsport.team.internal.web;

import jakarta.validation.constraints.NotBlank;

/** Body of POST /api/teams/{id}/guests: the name of the guest, someone without the app. */
record AddGuestRequest(@NotBlank String name) {
}
