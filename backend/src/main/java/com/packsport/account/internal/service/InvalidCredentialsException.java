package com.packsport.account.internal.service;

/**
 * Thrown on a failed login. The message never says whether the email exists,
 * so nobody can find out who has an account.
 */
public class InvalidCredentialsException extends RuntimeException {

    public InvalidCredentialsException() {
        super("Wrong email or password");
    }
}
