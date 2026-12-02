package com.packsport.team.internal.service;

/** Only a member of the team may do this (send or answer a challenge, US-53). Answered with a 403. */
public class NotTeamMemberException extends RuntimeException {

    public NotTeamMemberException() {
        super("Only a member of the team can do this");
    }
}
