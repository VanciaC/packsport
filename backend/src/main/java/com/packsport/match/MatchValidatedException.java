package com.packsport.match;

/**
 * The match is validated (US-16): its score can't change any more, nor its stats once the rating
 * window is over (#373). Answered with a 409.
 */
public class MatchValidatedException extends RuntimeException {

    public MatchValidatedException() {
        super("The match is validated: its score can't change any more");
    }

    /** #373: the stats stay open after validation, until the end of the rating window. */
    public static MatchValidatedException statsClosed() {
        return new MatchValidatedException("The rating window is over: the stats of this match can't change any more");
    }

    /** #396: rating closed early, everyone having rated, and no player's answer waited any more. */
    public static MatchValidatedException statsClosedEarly() {
        return new MatchValidatedException("Everyone has rated: the stats of this match can't change any more");
    }

    private MatchValidatedException(String message) {
        super(message);
    }
}
