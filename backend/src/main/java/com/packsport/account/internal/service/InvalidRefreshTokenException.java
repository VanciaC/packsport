package com.packsport.account.internal.service;

/** Thrown when a refresh token is unknown, expired, already used or revoked: the player must log in again. */
public class InvalidRefreshTokenException extends RuntimeException {

    public InvalidRefreshTokenException() {
        super("Invalid or expired refresh token, log in again");
    }
}
