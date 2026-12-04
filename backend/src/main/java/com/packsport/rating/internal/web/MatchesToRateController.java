package com.packsport.rating.internal.web;

import com.packsport.match.TeamLook;
import com.packsport.match.TeamLooks;
import com.packsport.rating.internal.service.MatchToRate;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Stream;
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
    private final TeamLooks teamLooks;

    MatchesToRateController(RatingService ratingService, TeamLooks teamLooks) {
        this.ratingService = ratingService;
        this.teamLooks = teamLooks;
    }

    /** Matches whose rating window is open, latest played first; empty if there is none. */
    @GetMapping("/api/me/matches-to-rate")
    List<MatchToRateResponse> list(@CurrentPlayer UUID playerId) {
        List<MatchToRate> toRate = ratingService.findToRate(playerId);
        // One query for the crests of every team of these matches.
        Map<UUID, TeamLook> looks = teamLooks.of(toRate.stream()
                .flatMap(match -> Stream.of(match.match().sideATeamId(), match.match().sideBTeamId()))
                .filter(Objects::nonNull)
                .toList());
        return toRate.stream().map(match -> MatchToRateResponse.from(match, looks)).toList();
    }
}
