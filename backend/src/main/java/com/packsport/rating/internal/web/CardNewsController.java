package com.packsport.rating.internal.web;

import com.packsport.account.CurrentPlayer;
import com.packsport.rating.internal.service.CardNewsService;
import com.packsport.sport.UnknownSportException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

/**
 * What reached the logged-in player's card since they last looked at it (US-59, #188): the
 * badge on "Ma carte" and the new card shown face down. Under /api/me: only for yourself.
 */
@RestController
class CardNewsController {

    private final CardNewsService news;

    CardNewsController(CardNewsService news) {
        this.news = news;
    }

    /**
     * @param newRatings   ratings your card counts since you last looked at it
     * @param newMatchCard whether "Dernier match" shows a match you have not seen yet
     */
    record CardNewsResponse(int newRatings, boolean newMatchCard) {
    }

    @GetMapping("/api/me/card/news")
    ResponseEntity<CardNewsResponse> news(@CurrentPlayer UUID playerId, @RequestParam String sportCode) {
        return ResponseEntity.of(news.news(playerId, sportCode)
                .map(found -> new CardNewsResponse(found.newRatings(), found.newMatchCard())));
    }

    /** You looked at your card: what it holds now is no longer news. */
    @PutMapping("/api/me/card/seen")
    ResponseEntity<Void> seen(@CurrentPlayer UUID playerId, @RequestParam String sportCode) {
        return news.markSeen(playerId, sportCode)
                ? ResponseEntity.noContent().build()
                : ResponseEntity.notFound().build();
    }

    @ExceptionHandler(UnknownSportException.class)
    ProblemDetail handleUnknownSport(UnknownSportException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, ex.getMessage());
    }
}
