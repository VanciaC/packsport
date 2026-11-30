package com.packsport.account.internal.service;

/** Thrown when an account asks for more emails of one kind than allowed per hour. */
public class TooManyEmailsException extends RuntimeException {

    public TooManyEmailsException() {
        super("Too many emails sent recently, try again in an hour");
    }
}
