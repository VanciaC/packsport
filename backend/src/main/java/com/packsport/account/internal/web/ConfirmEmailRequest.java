package com.packsport.account.internal.web;

import jakarta.validation.constraints.NotBlank;

/** Request body for POST /api/auth/confirm-email: the token from the email link. */
record ConfirmEmailRequest(@NotBlank String token) {
}
