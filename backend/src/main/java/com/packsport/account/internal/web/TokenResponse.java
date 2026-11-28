package com.packsport.account.internal.web;

import com.packsport.account.internal.service.AuthTokens;

import java.util.UUID;

/**
 * Returned by sign-up, login and refresh. The client sends {@code accessToken} as
 * {@code Authorization: Bearer ...}, and exchanges {@code refreshToken} for a new pair
 * when the access token expires (after {@code expiresIn} seconds).
 */
record TokenResponse(String accessToken, String tokenType, long expiresIn, String refreshToken, PlayerSummary player) {

    record PlayerSummary(UUID id, String handle) {
    }

    static TokenResponse from(AuthTokens tokens) {
        return new TokenResponse(tokens.accessToken(), "Bearer", tokens.accessTokenTtl().toSeconds(),
                tokens.refreshToken(), new PlayerSummary(tokens.player().id(), tokens.player().handle()));
    }
}
