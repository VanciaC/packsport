package com.packsport.match.internal.service;

import com.packsport.sport.Score;

import java.util.UUID;

/**
 * Input for entering the score of a match (US-15).
 *
 * @param enteredBy the player entering it, the logged-in player
 */
public record RecordScore(UUID enteredBy, Score score) {
}
