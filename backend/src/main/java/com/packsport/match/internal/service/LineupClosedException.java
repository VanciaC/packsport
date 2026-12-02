package com.packsport.match.internal.service;

/** The match has kicked off: its line-ups no longer change (#210). Answered with a 409. */
public class LineupClosedException extends RuntimeException {

    public LineupClosedException() {
        super("The match is already played: its line-ups no longer change");
    }
}
