package com.packsport.player;

/** A guest's link that is unknown, expired, used already, or replaced by a new one (US-52). */
public class InvalidGuestClaimException extends RuntimeException {

    public InvalidGuestClaimException() {
        super("This link to take back a guest's profile no longer works");
    }
}
