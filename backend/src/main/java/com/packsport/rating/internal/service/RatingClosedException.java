package com.packsport.rating.internal.service;

/**
 * The request is valid, but not now: the score is not entered yet, or the rating
 * window is over. Answered with {@code 409 Conflict}.
 */
public class RatingClosedException extends RuntimeException {

    public RatingClosedException(String message) {
        super(message);
    }
}
