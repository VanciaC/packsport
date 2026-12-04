package com.packsport.team.internal.model;

/**
 * A team always has its captain (US-10): the captain hands the armband over to another member
 * before leaving the team.
 */
public class CaptainMustHandOverException extends RuntimeException {

    public CaptainMustHandOverException() {
        super("The captain hands the armband over to another member before leaving");
    }
}
