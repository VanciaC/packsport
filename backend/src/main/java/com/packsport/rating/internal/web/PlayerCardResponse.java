package com.packsport.rating.internal.web;

import com.packsport.rating.internal.model.CardPeriod;
import com.packsport.rating.internal.service.CardScale;
import com.packsport.rating.internal.service.PlayerCard;

import java.time.Instant;
import java.util.List;
import java.util.OptionalDouble;
import java.util.UUID;

/**
 * JSON of the player card (US-29). Each value comes twice, both out of 10: rounded to one
 * decimal as the card shows it ({@code rating}, {@code overall}) and raw ({@code value},
 * {@code overallValue}), which the radar chart uses (RG-13: branches graduated from 0 to 10).
 * A value is null while it has fewer than three raters (RG-09).
 *
 * @param period        which matches count (RG-18): ALL_TIME, SEASON or LAST_30_DAYS
 * @param periodStart   first instant counted; null for ALL_TIME
 * @param overallChange evolution of the overall rating over 30 days (RG-17), one decimal,
 *                      signed; null when the rating now or 30 days ago is hidden
 * @param photoUrl the profile photo (US-03), relative to the API; null if none
 * @param atout always null for now: filled by US-56 (#102), the card keeps the slot
 */
record PlayerCardResponse(
        UUID playerId,
        String displayName,
        String handle,
        String photoUrl,
        boolean guest,
        String sportCode,
        CardPeriod period,
        Instant periodStart,
        int ratedBy,
        int matchesRated,
        Double overall,
        Double overallValue,
        Double overallChange,
        List<CategoryResponse> categories,
        FairPlayResponse fairPlay,
        String atout) {

    /** @param change evolution over 30 days (RG-17), like {@code overallChange} */
    record CategoryResponse(
            String code, String name, Double rating, Double value, Double change, int raterCount, boolean shown) {
    }

    record FairPlayResponse(Double rating, Double value, Double change, int raterCount, boolean shown) {
    }

    static PlayerCardResponse from(PlayerCard card) {
        List<CategoryResponse> categories = card.categories().stream()
                .map(line -> new CategoryResponse(line.code(), line.name(), cardRating(line.value()),
                        raw(line.value()), cardRating(line.change()), line.raterCount(), line.isShown()))
                .toList();
        PlayerCard.Line fair = card.fairPlay();
        FairPlayResponse fairPlay = fair == null ? null : new FairPlayResponse(
                cardRating(fair.value()), raw(fair.value()), cardRating(fair.change()), fair.raterCount(),
                fair.isShown());
        return new PlayerCardResponse(card.player().id(), card.player().displayName(), card.player().handle(),
                card.player().photoUrl(), card.player().guest(), card.sportCode(), card.period(), card.periodStart(),
                card.ratedBy(), card.matchesRated(), cardRating(card.overall()), raw(card.overall()),
                cardRating(card.overallChange()), categories, fairPlay, null);
    }

    private static Double cardRating(OptionalDouble value) {
        return value.isPresent() ? CardScale.toCardValue(value.getAsDouble()) : null;
    }

    private static Double raw(OptionalDouble value) {
        return value.isPresent() ? value.getAsDouble() : null;
    }
}
