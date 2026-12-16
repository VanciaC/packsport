package com.packsport.rating.internal.web;

import com.packsport.player.BadgeTitles.BadgeTitle;
import com.packsport.player.CardLooks.CardLook;
import com.packsport.rating.internal.service.MiniCardService;
import com.packsport.rating.internal.service.MiniCardService.MiniCard;
import com.packsport.sport.UnknownSportException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

/** US-73 (#331): the cards of several players in small, for the pages that list them. */
@RestController
class MiniCardController {

    /** How many cards are asked at once: a match has far fewer players, a long list comes in parts. */
    private static final int MAX_PLAYERS = 50;

    private final MiniCardService cards;

    MiniCardController(MiniCardService cards) {
        this.cards = cards;
    }

    /**
     * @param overallValue out of 10, as on the card of the player; null while it has too few raters
     * @param atout        the title of the card, with what its crest is drawn from; null without one
     * @param atoutCode    WALL or badge:PEAK
     * @param atoutTier    BRONZE to MYTHIC; null for an atout or a badge with a single level
     * @param atoutFamily  the family of its badge; null for an atout open to everyone
     */
    record MiniCardResponse(UUID playerId, String displayName, String photoUrl, Double overallValue, String atout,
            String atoutCode, String atoutTier, String atoutFamily, CardLook look) {

        static MiniCardResponse from(MiniCard card, String sportCode) {
            BadgeTitle title = card.title();
            return new MiniCardResponse(card.player().id(), card.player().displayName(), card.player().photoUrl(),
                    card.overall().isPresent() ? card.overall().getAsDouble() : null,
                    title == null ? null : title.title(),
                    title == null ? null : card.player().cardAtout(sportCode),
                    title == null ? null : title.tier(),
                    title == null ? null : title.family(),
                    card.look());
        }
    }

    /** In the order asked; a guest, or an unknown player, has no card and is left out. */
    @GetMapping("/api/players/mini-cards")
    List<MiniCardResponse> cards(@RequestParam String sportCode, @RequestParam List<UUID> ids) {
        if (ids.size() > MAX_PLAYERS) {
            throw new IllegalArgumentException("Ask for " + MAX_PLAYERS + " players at most");
        }
        return cards.cards(ids, sportCode, Instant.now()).stream()
                .map(card -> MiniCardResponse.from(card, sportCode))
                .toList();
    }

    @ExceptionHandler({IllegalArgumentException.class, UnknownSportException.class})
    ProblemDetail handleBadRequest(RuntimeException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, ex.getMessage());
    }
}
