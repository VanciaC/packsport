package com.packsport.match.internal.service;

/** #270: only a captain or a manager of the opponent team answers its request. Answered with a 403. */
public class NotOpponentManagerException extends RuntimeException {

    public NotOpponentManagerException() {
        super("Only a captain or a manager of the opponent team can answer");
    }
}
