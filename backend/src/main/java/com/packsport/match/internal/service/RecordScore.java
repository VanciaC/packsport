package com.packsport.match.internal.service;

import com.packsport.sport.Score;

import java.util.UUID;

/**
 * Input for entering the score of a match (US-15).
 *
 * @param enteredBy the player entering it; replaced by the logged-in player once authentication exists (#15)
 */
public record RecordScore(UUID enteredBy, Score score) {
}
