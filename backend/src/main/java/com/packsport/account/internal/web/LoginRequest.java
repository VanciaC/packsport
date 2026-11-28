package com.packsport.account.internal.web;

import jakarta.validation.constraints.NotBlank;

/** Request body for POST /api/auth/login. */
record LoginRequest(@NotBlank String email, @NotBlank String password) {
}
