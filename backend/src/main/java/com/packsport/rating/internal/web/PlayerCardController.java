package com.packsport.rating.internal.web;

import com.packsport.account.CurrentPlayer;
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

import java.util.UUID;

/** The player card (US-29), nested under the player URL; the rating module computes it. */
@RestController
class PlayerCardController {

    private final PlayerCardService cards;

    PlayerCardController(PlayerCardService cards) {
        this.cards = cards;
    }

    /**
     * Any logged-in player can see a card; profile privacy comes with US-05 (V1.1).
     * {@code period} (RG-18): ALL_TIME (default), SEASON, LAST_30_DAYS or LAST_MATCH; another value
     * is a 400.
     */
    @GetMapping("/api/players/{playerId}/card")
    ResponseEntity<PlayerCardResponse> card(
            @CurrentPlayer UUID viewerId,
            @PathVariable UUID playerId,
            @RequestParam String sportCode,
            @RequestParam(defaultValue = "ALL_TIME") CardPeriod period) {
        return ResponseEntity.of(cards.card(playerId, sportCode, period)
                .map(card -> PlayerCardResponse.from(card, playerId.equals(viewerId))));
    }

    @ExceptionHandler(UnknownSportException.class)
    ProblemDetail handleUnknownSport(UnknownSportException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, ex.getMessage());
    }
}
