package com.packsport.cosmetic.internal.web;

import com.packsport.account.CurrentPlayer;
import com.packsport.cosmetic.internal.model.RewardKind;
import com.packsport.cosmetic.internal.service.CardFavouriteService;
import com.packsport.cosmetic.internal.service.CardFavouriteService.FavouriteCard;
import com.packsport.cosmetic.internal.service.CardFavouriteService.Favourites;
import com.packsport.cosmetic.internal.service.InvalidCardLookException;
import com.packsport.cosmetic.internal.service.TooManyFavouriteCardsException;
import com.packsport.player.CardLooks.CardLook;
import com.packsport.sport.UnknownSportException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

/** US-67 (#320): the cards you composed and keep, and the pieces you like. */
@RestController
class CardFavouriteController {

    private final CardFavouriteService favourites;

    CardFavouriteController(CardFavouriteService favourites) {
        this.favourites = favourites;
    }

    /** @param titleCode the atout's code; left out for a card without a title */
    record FavouriteCardRequest(@NotNull @Valid CardLookRequest look, @Size(max = 60) String titleCode) {
    }

    record FavouriteCardResponse(UUID id, CardLook look, String titleCode) {

        static FavouriteCardResponse from(FavouriteCard card) {
            return new FavouriteCardResponse(card.id(), card.look(), card.titleCode());
        }
    }

    record LikedPieceResponse(String kind, String code) {
    }

    record CardFavouritesResponse(List<FavouriteCardResponse> cards, List<LikedPieceResponse> pieces) {

        static CardFavouritesResponse from(Favourites favourites) {
            return new CardFavouritesResponse(
                    favourites.cards().stream().map(FavouriteCardResponse::from).toList(),
                    favourites.pieces().stream()
                            .map(piece -> new LikedPieceResponse(piece.kind().name(), piece.code()))
                            .toList());
        }
    }

    /** Latest first. Each card can be put on as it is: a lost piece comes as the default one. */
    @GetMapping("/api/me/card-favourites/{sportCode}")
    CardFavouritesResponse mine(@CurrentPlayer UUID playerId, @PathVariable String sportCode) {
        return CardFavouritesResponse.from(favourites.of(playerId, sportCode));
    }

    /** Keeps a card, 12 at most. */
    @PostMapping("/api/me/card-favourites/{sportCode}/cards")
    @ResponseStatus(HttpStatus.CREATED)
    FavouriteCardResponse keep(@CurrentPlayer UUID playerId, @PathVariable String sportCode,
            @Valid @RequestBody FavouriteCardRequest request) {
        return FavouriteCardResponse.from(favourites.keep(playerId, sportCode, request.look().toLook(),
                request.titleCode(), Instant.now()));
    }

    @DeleteMapping("/api/me/card-favourites/{sportCode}/cards/{cardId}")
    ResponseEntity<Void> remove(@CurrentPlayer UUID playerId, @PathVariable String sportCode,
            @PathVariable UUID cardId) {
        favourites.remove(playerId, cardId);
        return ResponseEntity.noContent().build();
    }

    /** Likes a piece: {@code /api/me/card-favourites/FOOTBALL/pieces/FRAME/GOLD}. */
    @PutMapping("/api/me/card-favourites/{sportCode}/pieces/{kind}/{code}")
    ResponseEntity<Void> like(@CurrentPlayer UUID playerId, @PathVariable String sportCode,
            @PathVariable RewardKind kind, @PathVariable String code) {
        favourites.like(playerId, sportCode, kind, code, Instant.now());
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/api/me/card-favourites/{sportCode}/pieces/{kind}/{code}")
    ResponseEntity<Void> unlike(@CurrentPlayer UUID playerId, @PathVariable String sportCode,
            @PathVariable RewardKind kind, @PathVariable String code) {
        favourites.unlike(playerId, sportCode, kind, code);
        return ResponseEntity.noContent().build();
    }

    @ExceptionHandler({UnknownSportException.class, InvalidCardLookException.class})
    ProblemDetail handleInvalid(RuntimeException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, ex.getMessage());
    }

    @ExceptionHandler(TooManyFavouriteCardsException.class)
    ProblemDetail handleTooMany(TooManyFavouriteCardsException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, ex.getMessage());
    }
}
