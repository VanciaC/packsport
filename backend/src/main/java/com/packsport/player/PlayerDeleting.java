package com.packsport.player;

import java.util.UUID;

/**
 * US-06: a player is deleting their account. Published synchronously, inside the transaction of
 * the deletion, before the player row is anonymized: each module wipes what is personal (their
 * card, friends, invitations, places in teams and upcoming matches) and keeps what the others
 * need (places in played matches, stats, the ratings given, made anonymous). A listener that
 * fails rolls the whole deletion back.
 *
 * <p>
 * Like a Laravel event with synchronous listeners: the player module does not know who listens,
 * so the modules that depend on it stay out of its code.
 */
public record PlayerDeleting(UUID playerId) {
}
