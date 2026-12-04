package com.packsport.team.internal.service;

/**
 * Only the captain or a manager of the team may do this (US-10): change its roster, its
 * invitations or its look. Answered with a 403.
 */
public class NotTeamManagerException extends RuntimeException {

    public NotTeamManagerException() {
        super("Only the captain or a manager of the team can do this");
    }
}
