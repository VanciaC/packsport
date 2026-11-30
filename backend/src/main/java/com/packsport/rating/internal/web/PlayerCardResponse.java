package com.packsport.rating.internal.web;

import com.packsport.rating.internal.service.CardScale;
import com.packsport.rating.internal.service.PlayerCard;

import java.util.List;
import java.util.OptionalDouble;
import java.util.UUID;

/**
 * JSON of the player card (US-29). Each value comes twice: converted for the card
 * ({@code rating} out of 100, {@code stars} for fair play) and raw ({@code value}, 1 to 10),
 * which the radar chart uses (RG-13: branches graduated from 0 to 10).
 * A value is null while it has fewer than three raters (RG-09).
 *
 * @param atout always null for now: filled by US-56 (#102), the card keeps the slot
 */
record PlayerCardResponse(
        UUID playerId,
        String displayName,
        String handle,
        boolean guest,
        String sportCode,
        int ratedBy,
        int matchesRated,
        Integer overall,
        Double overallValue,
        List<CategoryResponse> categories,
        FairPlayResponse fairPlay,
        String atout) {

    record CategoryResponse(String code, String name, Integer rating, Double value, int raterCount, boolean shown) {
    }

    record FairPlayResponse(Double stars, Double value, int raterCount, boolean shown) {
    }

    static PlayerCardResponse from(PlayerCard card) {
        List<CategoryResponse> categories = card.categories().stream()
                .map(line -> new CategoryResponse(line.code(), line.name(), cardRating(line.value()),
                        raw(line.value()), line.raterCount(), line.isShown()))
                .toList();
        PlayerCard.Line fair = card.fairPlay();
        FairPlayResponse fairPlay = fair == null ? null : new FairPlayResponse(
                fair.isShown() ? CardScale.toStars(fair.value().getAsDouble()) : null,
                raw(fair.value()), fair.raterCount(), fair.isShown());
        return new PlayerCardResponse(card.player().id(), card.player().displayName(), card.player().handle(),
                card.player().guest(), card.sportCode(), card.ratedBy(), card.matchesRated(),
                cardRating(card.overall()), raw(card.overall()), categories, fairPlay, null);
    }

    private static Integer cardRating(OptionalDouble value) {
        return value.isPresent() ? CardScale.toCardRating(value.getAsDouble()) : null;
    }

    private static Double raw(OptionalDouble value) {
        return value.isPresent() ? value.getAsDouble() : null;
    }
}
