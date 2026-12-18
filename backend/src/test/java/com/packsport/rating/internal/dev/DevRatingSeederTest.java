package com.packsport.rating.internal.dev;

import com.packsport.TestcontainersConfiguration;
import com.packsport.match.MatchDirectory;
import com.packsport.match.MatchSummary;
import com.packsport.player.PlayerDirectory;
import com.packsport.rating.internal.model.PlayerRating;
import com.packsport.rating.internal.repository.PlayerRatingRepository;
import com.packsport.rating.internal.service.PlayerCard;
import com.packsport.rating.internal.model.CardPeriod;
import com.packsport.rating.internal.service.CardHistory;
import com.packsport.rating.internal.service.PlayerCardService;
import com.packsport.rating.internal.service.RatingWindow;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.ActiveProfiles;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

/** The {@code dev} profile runs the seeders when the context starts, on its own database. */
@SpringBootTest
@ActiveProfiles("dev")
@Import(TestcontainersConfiguration.class)
class DevRatingSeederTest {

    @Autowired
    private PlayerRatingRepository ratings;

    @Autowired
    private MatchDirectory matches;

    @Autowired
    private PlayerDirectory players;

    @Autowired
    private PlayerCardService cards;

    /** The demo matches open for rating: not Alice's older season (#56), validated long ago. */
    private List<MatchSummary> rated() {
        Instant now = Instant.now();
        return matches.findWithScore().stream()
                .filter(match -> RatingWindow.isOpen(match.ratingOpensAt(), now))
                .toList();
    }

    @Test
    void ratesEveryOtherPlayerInEachMatchWithAScore() {
        List<PlayerRating> all = ratings.findAll();
        List<MatchSummary> scored = rated();

        assertThat(scored).hasSize(6);
        UUID bob = players.findAllIds().get(1);
        MatchSummary latest = scored.getLast();
        // The scored demo matches have no guest: n players give n - 1 ratings each, except Bob
        // in the latest match, who still has it to rate (RG-04).
        for (MatchSummary match : scored) {
            int present = match.sides().size();
            int expected = present * (present - 1) - (match.equals(latest) ? present - 1 : 0);
            assertThat(all).filteredOn(rating -> rating.getMatchId().equals(match.id())).hasSize(expected);
        }
        assertThat(all).noneMatch(rating -> rating.getMatchId().equals(latest.id())
                && rating.getRaterId().equals(bob));
        assertThat(all).noneMatch(rating -> players.isGuest(rating.getRaterId()));
    }

    @Test
    void leavesTheLatestMatchLockedForBob() {
        UUID bob = players.findAllIds().get(1);

        PlayerCard card = cards.card(bob, "FOOTBALL").orElseThrow();

        assertThat(card.lock()).isNotNull();
        assertThat(card.lock().matchId()).isEqualTo(rated().getLast().id());
        assertThat(card.lock().rated()).isZero();
        // Every other scored match Bob played in counts.
        long bobsOthers = rated().stream()
                .filter(match -> match.attended(bob) && !match.id().equals(card.lock().matchId()))
                .count();
        assertThat(card.matchesRated()).isEqualTo((int) bobsOthers);
    }

    @Test
    void alicesRatingsRiseOverHerSixMatches() {
        UUID alice = players.findAllIds().getFirst();

        CardHistory history = cards.history(alice, "FOOTBALL", CardPeriod.ALL_TIME, Instant.now()).orElseThrow();

        // Latest first: the progress curve (#52) has six points, ending higher than it starts.
        // #343: the history lists her unrated matches too; the curve joins the rated ones.
        List<Double> overall = history.matches().stream()
                .filter(entry -> entry.overall().isPresent())
                .map(entry -> entry.overall().getAsDouble())
                .toList();
        assertThat(overall).hasSize(6);
        assertThat(overall.getFirst()).isGreaterThan(overall.getLast());
        assertThat(overall.stream().distinct()).hasSizeGreaterThan(3);
    }

    @Test
    void alicesRatingJumpsToShowEveryBadgeLevel() {
        UUID alice = players.findAllIds().getFirst();

        CardHistory history = cards.history(alice, "FOOTBALL", CardPeriod.ALL_TIME, Instant.now()).orElseThrow();

        // #56: latest first. Her last three against her first three: a rise past 4.0 (progress,
        // legend) to a mean from 8.0 to 8.5 (peak, diamond).
        // #343: the history lists her unrated matches too; the curve joins the rated ones.
        List<Double> overall = history.matches().stream()
                .filter(entry -> entry.overall().isPresent())
                .map(entry -> entry.overall().getAsDouble())
                .toList();
        double last = overall.subList(0, 3).stream().mapToDouble(Double::doubleValue).average().orElseThrow();
        double first = overall.subList(3, 6).stream().mapToDouble(Double::doubleValue).average().orElseThrow();
        assertThat(last - first).isGreaterThanOrEqualTo(4.0);
        assertThat(last).isBetween(8.0, 8.49);
    }

    @Test
    void oneRaterInThreeSignsAndAliceSeesItOnHerLatestMatchCard() {
        UUID alice = players.findAllIds().getFirst();

        PlayerCard card = cards.card(alice, "FOOTBALL", CardPeriod.LAST_MATCH).orElseThrow();

        assertThat(ratings.findAll()).anyMatch(PlayerRating::isSigned).anyMatch(rating -> !rating.isSigned());
        assertThat(card.signedRatings()).isNotEmpty();
        assertThat(card.anonymousWaiting()).isFalse();
    }

    @Test
    void fillsThePlayerCards() {
        UUID firstPlayer = players.findAllIds().getFirst();

        PlayerCard card = cards.card(firstPlayer, "FOOTBALL").orElseThrow();

        assertThat(card.ratedBy()).isGreaterThanOrEqualTo(3);
        assertThat(card.overall()).isPresent();
        assertThat(card.fairPlay().isShown()).isTrue();
    }
}
