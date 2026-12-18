package com.packsport.rating.internal.web;

import com.packsport.account.CurrentPlayer;
import com.packsport.match.MatchResult;
import com.packsport.rating.internal.model.CardPeriod;
import com.packsport.rating.internal.service.CardHistory;
import com.packsport.rating.internal.service.CardScale;
import com.packsport.rating.internal.service.PlayerCardService;
import com.packsport.sport.PeriodScore;
import com.packsport.sport.Side;
import com.packsport.sport.UnknownSportException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.List;
import java.util.OptionalDouble;
import java.util.UUID;

/**
 * The logged-in player's card history (US-18): the matches of a period they played, rated or not
 * (#343), each with the overall rating of that match. Each row opens the match card
 * ({@code /api/players/{id}/card?period=MATCH&matchId=}). Under /api/me: only for yourself.
 */
@RestController
class CardHistoryController {

    private final PlayerCardService cards;

    CardHistoryController(PlayerCardService cards) {
        this.cards = cards;
    }

    /**
     * @param periodStart first instant counted; null for every match
     */
    record CardHistoryResponse(CardPeriod period, Instant periodStart, List<EntryResponse> matches) {
    }

    /**
     * @param side         the player's side, A or B
     * @param ownName      free name of the player's side; null for the default name
     * @param opponentName free name of the other side; null for the default name
     * @param score        the periods of the score, side A first; empty without a score
     * @param result       WIN, DRAW or LOSS for the player; null without a score
     * @param overall      the overall rating of this match, out of 10 with one decimal, as the card
     *                     shows it; null while hidden (RG-09) or locked
     * @param locked       RG-04: rate enough players of this match to see its ratings
     * @param raters       #343: distinct players whose ratings of it count; its rating shows
     *                     from 3 (RG-09). 0 while locked, or before any rating
     * @param categories   each radar category of this match, in the sport's order (US-31)
     * @param stats        the player's own stats in it (goals, assists), in the sport's order
     * @param manOfTheMatch whether the player was man of the match in it; null if they hide it
     */
    record EntryResponse(UUID matchId, Instant playedAt, String location, Side side, String ownName,
            String opponentName, List<PeriodScore> score, MatchResult result, Double overall, boolean locked,
            int raters, List<CategoryRatingResponse> categories, List<StatResponse> stats, Boolean manOfTheMatch) {

        static EntryResponse from(CardHistory.Entry entry) {
            return new EntryResponse(entry.matchId(), entry.playedAt(), entry.location(), entry.side(),
                    entry.ownName(), entry.opponentName(), entry.score(), entry.result(), cardValue(entry.overall()),
                    entry.locked(), entry.raters(), entry.categories().stream()
                            .map(category -> new CategoryRatingResponse(category.code(), cardValue(category.value())))
                            .toList(),
                    entry.stats().entrySet().stream().map(stat -> new StatResponse(stat.getKey(), stat.getValue()))
                            .toList(),
                    entry.manOfTheMatch());
        }
    }

    /** @param rating out of 10 with one decimal, as the card shows it; null under 3 raters or while locked */
    record CategoryRatingResponse(String code, Double rating) {
    }

    /** @param value the player's own count in the match, e.g. 2 goals */
    record StatResponse(String code, int value) {
    }

    private static Double cardValue(OptionalDouble value) {
        return value.isPresent() ? CardScale.toCardValue(value.getAsDouble()) : null;
    }

    /** {@code period}: ALL_TIME (default), SEASON or LAST_30_DAYS; another value is a 400. */
    @GetMapping("/api/me/card/history")
    ResponseEntity<CardHistoryResponse> history(
            @CurrentPlayer UUID playerId,
            @RequestParam String sportCode,
            @RequestParam(defaultValue = "ALL_TIME") CardPeriod period) {
        return ResponseEntity.of(cards.history(playerId, sportCode, period, Instant.now())
                .map(history -> new CardHistoryResponse(history.period(), history.periodStart(),
                        history.matches().stream().map(EntryResponse::from).toList())));
    }

    @ExceptionHandler({UnknownSportException.class, IllegalArgumentException.class})
    ProblemDetail handleBadRequest(RuntimeException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, ex.getMessage());
    }
}
