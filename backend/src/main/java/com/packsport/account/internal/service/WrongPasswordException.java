package com.packsport.account.internal.service;

/** US-06: the password typed to confirm the deletion of the account is not the account's. */
public class WrongPasswordException extends RuntimeException {

    public WrongPasswordException() {
        super("Wrong password");
    }
}
