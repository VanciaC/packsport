package com.packsport.player;

import java.util.UUID;

/**
 * A guest is being merged into an existing account (US-52). Published synchronously, inside the
 * merge's transaction: each module moves what it has of the guest (the match module their places
 * in matches, the team module their memberships). The match module runs first and may refuse with
 * {@link GuestMergeConflictException} before anything is written. The guest's row and the link are
 * then deleted.
 *
 * @param guestId  the guest taken back
 * @param playerId the account's player who takes them back
 */
public record GuestMerging(UUID guestId, UUID playerId) {
}
