package com.packsport.player;

/** The player already said they are a man or a woman (#183): it can't change. Answered with a 409. */
public class SexAlreadySetException extends RuntimeException {

    public SexAlreadySetException() {
        super("The sex is already set and can no longer change");
    }
}
