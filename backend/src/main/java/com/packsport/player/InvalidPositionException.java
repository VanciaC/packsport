package com.packsport.player;

/** The position is not one the sport offers (US-03). Answered with a 400. */
public class InvalidPositionException extends RuntimeException {

    public InvalidPositionException(String sportCode, String positionCode) {
        super("Unknown position " + positionCode + " in " + sportCode);
    }
}
