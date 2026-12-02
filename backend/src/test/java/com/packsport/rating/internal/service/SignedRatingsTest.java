package com.packsport.rating.internal.service;

import com.packsport.rating.internal.model.PlayerRating;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

/** RG-05 with signed ratings (US-58): a lone anonymous rating waits next to signed ones. */
class SignedRatingsTest {

    private static final UUID MATCH = UUID.randomUUID();
    private static final UUID RATED = UUID.randomUUID();

    @Test
    void aLoneAnonymousRatingNextToSignedOnesIsWithheld() {
        assertThat(SignedRatings.withheldMatches(ratings(2, 1))).containsExactly(MATCH);
    }

    @Test
    void twoAnonymousRatingsCount() {
        assertThat(SignedRatings.withheldMatches(ratings(2, 2))).isEmpty();
    }

    @Test
    void withoutSignedRatingsNothingIsWithheld() {
        // One anonymous rating alone is hidden by RG-09 (3 raters) anyway.
        assertThat(SignedRatings.withheldMatches(ratings(0, 1))).isEmpty();
        assertThat(SignedRatings.withheldMatches(ratings(0, 3))).isEmpty();
    }

    @Test
    void onlySignedRatingsHideNothing() {
        assertThat(SignedRatings.withheldMatches(ratings(3, 0))).isEmpty();
    }

    @Test
    void eachMatchIsJudgedApart() {
        List<PlayerRating> both = new ArrayList<>(ratings(2, 1));
        UUID other = UUID.randomUUID();
        both.add(rating(other, false));
        both.add(rating(other, false));

        assertThat(SignedRatings.withheldMatches(both)).containsExactly(MATCH);
    }

    private static List<PlayerRating> ratings(int signed, int anonymous) {
        List<PlayerRating> list = new ArrayList<>();
        for (int i = 0; i < signed; i++) {
            list.add(rating(MATCH, true));
        }
        for (int i = 0; i < anonymous; i++) {
            list.add(rating(MATCH, false));
        }
        return list;
    }

    private static PlayerRating rating(UUID match, boolean signed) {
        PlayerRating rating = new PlayerRating(match, "FOOTBALL", UUID.randomUUID(), RATED,
                Map.of("SPEED", 7.0), Instant.now());
        rating.sign(signed, Instant.now());
        return rating;
    }
}
