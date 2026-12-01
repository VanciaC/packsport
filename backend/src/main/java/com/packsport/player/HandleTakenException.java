package com.packsport.player;

/** Another player already has this name with this tag (US-03): the handle must stay unique. Answered with a 409. */
public class HandleTakenException extends RuntimeException {

    public HandleTakenException(String handle) {
        super("The handle " + handle + " is already taken");
    }
}
