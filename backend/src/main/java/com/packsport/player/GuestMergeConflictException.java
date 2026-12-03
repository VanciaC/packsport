package com.packsport.player;

import java.time.Instant;
import java.util.List;

/**
 * A guest cannot be merged into an account that played one of the same matches (US-52): they
 * are likely two people, or a mistake of the match's creator. Nothing is changed.
 */
public class GuestMergeConflictException extends RuntimeException {

    private final List<Instant> sharedMatches;

    /** @param sharedMatches when the matches both played took place, oldest first */
    public GuestMergeConflictException(List<Instant> sharedMatches) {
        super("This guest and your account played the same match");
        this.sharedMatches = List.copyOf(sharedMatches);
    }

    public List<Instant> getSharedMatches() {
        return sharedMatches;
    }
}
