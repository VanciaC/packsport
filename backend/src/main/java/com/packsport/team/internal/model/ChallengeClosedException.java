package com.packsport.team.internal.model;

/** The challenge was answered already, or its kickoff has passed (US-53). Answered with a 409. */
public class ChallengeClosedException extends RuntimeException {

    public ChallengeClosedException(TeamChallenge.Status status) {
        super(switch (status) {
            case ACCEPTED -> "The challenge was accepted already";
            case DECLINED -> "The challenge was declined already";
            default -> "The match of this challenge has started: it expired";
        });
    }
}
