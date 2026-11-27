package com.packsport.sport;

/** Thrown when a score is not valid for the sport it is entered for. */
public class InvalidScoreException extends RuntimeException {

    public InvalidScoreException(String message) {
        super(message);
    }
}
