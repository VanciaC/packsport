package com.packsport.account.internal.service;

/** Thrown when signing up with an email that already has an account. */
public class EmailAlreadyUsedException extends RuntimeException {

    public EmailAlreadyUsedException() {
        super("An account already exists with this email");
    }
}
