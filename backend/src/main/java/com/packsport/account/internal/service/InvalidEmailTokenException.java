package com.packsport.account.internal.service;

/** Thrown when the link of an email is unknown, expired or already used: the player asks for a new one. */
public class InvalidEmailTokenException extends RuntimeException {

    public InvalidEmailTokenException() {
        super("This link is invalid or expired, ask for a new one");
    }
}
