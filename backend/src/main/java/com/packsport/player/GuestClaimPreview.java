package com.packsport.player;

import java.time.Instant;

/**
 * What the page of a guest's link shows before signing up or merging (US-52).
 *
 * @param guestName     the name the guest was added under, offered at sign-up
 * @param invitedByName who made the link; null if their profile is gone
 */
public record GuestClaimPreview(String guestName, String invitedByName, Instant expiresAt) {
}
