package com.packsport.match.internal.web;

import jakarta.validation.constraints.NotBlank;

/** @param name how the guest is called on the match sheet (US-12) */
record AddMatchGuestRequest(@NotBlank String name) {
}
