package com.packsport.match;

/** The match is validated (US-16): its score and stats can't change any more. Answered with a 409. */
public class MatchValidatedException extends RuntimeException {

    public MatchValidatedException() {
        super("The match is validated: its score and stats can't change any more");
    }
}
