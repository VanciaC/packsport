package com.packsport.match.internal.service;

import com.packsport.sport.Side;

/** #297: the player does not speak for the side that contests or answers a score. Answered with a 403. */
public class NotScoreRepresentativeException extends RuntimeException {

    public NotScoreRepresentativeException(Side side) {
        super(side == Side.A
                ? "Only the creator of the match can answer for side A"
                : "Only a captain or a manager of the opponent team can contest the score or answer for it");
    }
}
