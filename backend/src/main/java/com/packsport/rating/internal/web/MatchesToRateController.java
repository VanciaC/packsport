package com.packsport.rating.internal.web;

import com.packsport.account.CurrentPlayer;
import com.packsport.rating.internal.service.RatingService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

/**
 * What the logged-in player still has to rate (US-20): the "Noter" entry of the app.
 * Under /api/me because the list depends on who asks.
 */
@RestController
class MatchesToRateController {

    private final RatingService ratingService;

    MatchesToRateController(RatingService ratingService) {
        this.ratingService = ratingService;
    }

    /** Matches whose rating window is open, latest played first; empty if there is none. */
    @GetMapping("/api/me/matches-to-rate")
    List<MatchToRateResponse> list(@CurrentPlayer UUID playerId) {
        return ratingService.findToRate(playerId).stream().map(MatchToRateResponse::from).toList();
    }
}
