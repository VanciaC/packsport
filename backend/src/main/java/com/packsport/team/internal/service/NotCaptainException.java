package com.packsport.team.internal.service;

/**
 * Only the captain of the team may do this (US-10): name or demote its managers, hand the
 * armband over, delete the team. Answered with a 403.
 */
public class NotCaptainException extends RuntimeException {

    public NotCaptainException() {
        super("Only the captain of the team can do this");
    }
}
