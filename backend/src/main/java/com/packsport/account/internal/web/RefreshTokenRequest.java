package com.packsport.account.internal.web;

import jakarta.validation.constraints.NotBlank;

/** Request body for POST /api/auth/refresh and POST /api/auth/logout. */
record RefreshTokenRequest(@NotBlank String refreshToken) {
}
