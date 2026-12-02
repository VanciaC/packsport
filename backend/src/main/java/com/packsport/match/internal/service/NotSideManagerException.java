package com.packsport.match.internal.service;

import com.packsport.sport.Side;

/** Only the manager of a side (its referent, or the creator) edits its line-up (#210). Answered with a 403. */
public class NotSideManagerException extends RuntimeException {

    public NotSideManagerException(Side side) {
        super("Only the manager of side " + side + " can change its line-up");
    }
}
