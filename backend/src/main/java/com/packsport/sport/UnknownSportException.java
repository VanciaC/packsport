package com.packsport.sport;

/** Thrown when a sport code matches no active sport, or no rules implementation. */
public class UnknownSportException extends RuntimeException {

    public UnknownSportException(String sportCode) {
        super("Unknown sport: " + sportCode);
    }
}
