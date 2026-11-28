package com.packsport.match.internal.web;

import com.packsport.match.internal.service.RecordScore;
import com.packsport.sport.PeriodScore;
import com.packsport.sport.Score;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;

import java.util.List;
import java.util.UUID;

/**
 * Request body for PUT /api/matches/{id}/score. A football score has one period:
 * {@code {"enteredBy": "...", "periods": [{"sideA": 3, "sideB": 2}]}}.
 */
record RecordScoreRequest(
        @NotNull UUID enteredBy,
        @NotEmpty List<@NotNull @Valid PeriodRequest> periods) {

    record PeriodRequest(@NotNull @PositiveOrZero Integer sideA, @NotNull @PositiveOrZero Integer sideB) {
    }

    RecordScore toCommand() {
        Score score = new Score(periods.stream().map(p -> new PeriodScore(p.sideA(), p.sideB())).toList());
        return new RecordScore(enteredBy, score);
    }
}
