package com.packsport.rating.internal.web;

import com.packsport.player.CardLooks.CardLook;
import com.packsport.player.Sex;
import com.packsport.player.StrongFoot;
import com.packsport.rating.internal.model.CardPeriod;
import com.packsport.rating.internal.service.PlayerCard;
import com.packsport.rating.internal.web.PlayerCardResponse.CategoryResponse;
import com.packsport.rating.internal.web.PlayerCardResponse.FairPlayResponse;
import com.packsport.rating.internal.web.PlayerCardResponse.RecordResponse;
import com.packsport.rating.internal.web.PlayerCardResponse.StatTotalResponse;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

/**
 * A player's card as anyone sees it through a shared link (US-61), without an account. Its own
 * record rather than {@link PlayerCardResponse}: a field added to the logged-in card never becomes
 * public by accident. Only what the card shows: the averages, never an individual rating, a signed
 * rating or a locked match (RG-09, US-58, RG-04). Same names as the card's fields, so the apps
 * draw it with the same components.
 */
record PublicCardResponse(
        UUID playerId,
        String displayName,
        String handle,
        String photoUrl,
        String position,
        StrongFoot strongFoot,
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
        String atout,
        String atoutCode,
        String atoutTier,
        String atoutBadge,
        String atoutFamily,
        int matchesPlayed,
        List<StatTotalResponse> stats,
        Integer manOfTheMatch,
        RecordResponse record,
        Sex sex,
        CardLook look) {

    static PublicCardResponse from(PlayerCard card) {
        // The logged-in card seen by another player: it already leaves out what is the player's own.
        PlayerCardResponse seen = PlayerCardResponse.from(card, false);
        return new PublicCardResponse(seen.playerId(), seen.displayName(), seen.handle(), seen.photoUrl(),
                seen.position(), seen.strongFoot(), seen.sportCode(), seen.period(), seen.periodStart(),
                seen.ratedBy(), seen.matchesRated(), seen.overall(), seen.overallValue(), seen.overallChange(),
                seen.categories(), seen.fairPlay(), seen.atout(), seen.atoutCode(), seen.atoutTier(),
                seen.atoutBadge(), seen.atoutFamily(), seen.matchesPlayed(), seen.stats(),
                seen.manOfTheMatch(), seen.record(), seen.sex(), seen.look());
    }
}
