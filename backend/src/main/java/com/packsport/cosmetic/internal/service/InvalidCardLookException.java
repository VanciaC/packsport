package com.packsport.cosmetic.internal.service;

/** The look names a piece that does not exist, or that the player has not unlocked. */
public class InvalidCardLookException extends RuntimeException {

    public InvalidCardLookException(String message) {
        super(message);
    }
}
