package com.packsport.account.internal.service;

import com.packsport.player.PlayerProfile;

import java.time.Duration;

/**
 * What a client receives after sign-up, login or refresh.
 *
 * @param accessToken    JWT to send as {@code Authorization: Bearer ...} on every request
 * @param accessTokenTtl how long the access token is valid
 * @param refreshToken   opaque token to exchange for a new pair when the access token expires; usable once
 */
public record AuthTokens(String accessToken, Duration accessTokenTtl, String refreshToken, PlayerProfile player) {
}
