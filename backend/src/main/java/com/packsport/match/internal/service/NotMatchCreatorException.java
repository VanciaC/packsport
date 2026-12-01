package com.packsport.match.internal.service;

/** Only the creator of a match may do this (delete it, US-16). Answered with a 403. */
public class NotMatchCreatorException extends RuntimeException {

    public NotMatchCreatorException() {
        super("Only the creator of the match can do this");
    }
}
