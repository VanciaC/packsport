package com.packsport.player;

/** The atout is not one the sport offers, or the player has not unlocked it (US-56). Answered with a 400. */
public class InvalidAtoutException extends RuntimeException {

    public InvalidAtoutException(String message) {
        super(message);
    }
}
