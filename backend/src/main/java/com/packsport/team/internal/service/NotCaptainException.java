package com.packsport.team.internal.service;

/** Only a captain of the team may do this (invite, cancel an invitation). Answered with a 403. */
public class NotCaptainException extends RuntimeException {

    public NotCaptainException() {
        super("Only a captain of the team can do this");
    }
}
