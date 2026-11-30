package com.packsport.account.internal.web;

import jakarta.validation.constraints.NotBlank;

/** Request body for POST /api/auth/password-reset. */
record PasswordResetRequest(@NotBlank String email) {
}
