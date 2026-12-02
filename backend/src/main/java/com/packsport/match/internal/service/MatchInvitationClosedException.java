package com.packsport.match.internal.service;

/** The match is already played: invitations to it have expired (US-54). Answered with a 409. */
public class MatchInvitationClosedException extends RuntimeException {

    public MatchInvitationClosedException() {
        super("The match is already played: its invitations have expired");
    }
}
