package com.packsport.player;

import java.time.Instant;

/**
 * A new link to take back a guest's profile (US-52): the app opens it at /claim/{token}. The
 * token is shown once, when the link is made: only its hash is kept.
 */
public record GuestClaimLink(String token, Instant expiresAt) {
}
