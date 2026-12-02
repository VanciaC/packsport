package com.packsport.rating.internal.service;

import java.util.UUID;

/**
 * No card for this match (US-18): the player was not rated in it, or it is still locked for
 * them (RG-04). Answered with a 404, as for a match that does not exist: a locked card must not
 * tell what it holds.
 */
public class MatchCardNotFoundException extends RuntimeException {

    public MatchCardNotFoundException(UUID matchId) {
        super("No match card for match " + matchId);
    }
}
