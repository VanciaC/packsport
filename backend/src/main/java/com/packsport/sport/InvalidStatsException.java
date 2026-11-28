package com.packsport.sport;

/** Thrown when player stats are not consistent with the sport's rules or with the score. */
public class InvalidStatsException extends RuntimeException {

    public InvalidStatsException(String message) {
        super(message);
    }
}
