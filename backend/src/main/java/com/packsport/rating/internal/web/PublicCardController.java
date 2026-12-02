package com.packsport.rating.internal.web;

import com.packsport.rating.internal.model.CardPeriod;
import com.packsport.rating.internal.service.PlayerCardService;
import com.packsport.sport.UnknownSportException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Set;
import java.util.UUID;

/**
 * A player's profile through a shared link (US-61): open without an account, so a friend who
 * does not use the app yet can see it. Read only, the card's averages over a period.
 */
@RestController
class PublicCardController {

    /** The periods of a profile: one-match cards stay inside the app, with the player's own data. */
    static final Set<CardPeriod> PERIODS = Set.of(CardPeriod.ALL_TIME, CardPeriod.SEASON, CardPeriod.LAST_30_DAYS);

    private final PlayerCardService cards;

    PublicCardController(PlayerCardService cards) {
        this.cards = cards;
    }

    /**
     * The card of a player with an account. 404 for an unknown id or a guest: a guest never
     * signed up, so they have no public page. {@code period}: ALL_TIME (default), SEASON or
     * LAST_30_DAYS; another one is a 400.
     */
    @GetMapping("/api/public/players/{playerId}/card")
    ResponseEntity<PublicCardResponse> card(
            @PathVariable UUID playerId,
            @RequestParam String sportCode,
            @RequestParam(defaultValue = "ALL_TIME") CardPeriod period) {
        if (!PERIODS.contains(period)) {
            throw new IllegalArgumentException("A profile shows ALL_TIME, SEASON or LAST_30_DAYS, not " + period);
        }
        return ResponseEntity.of(cards.card(playerId, sportCode, period)
                .filter(card -> !card.player().guest())
                .map(PublicCardResponse::from));
    }

    @ExceptionHandler({IllegalArgumentException.class, UnknownSportException.class})
    ProblemDetail handleBadRequest(RuntimeException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, ex.getMessage());
    }
}
