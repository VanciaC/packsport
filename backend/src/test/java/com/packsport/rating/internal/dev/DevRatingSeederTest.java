package com.packsport.rating.internal.dev;

import com.packsport.TestcontainersConfiguration;
import com.packsport.match.MatchDirectory;
import com.packsport.match.MatchSummary;
import com.packsport.player.PlayerDirectory;
import com.packsport.rating.internal.model.PlayerRating;
import com.packsport.rating.internal.repository.PlayerRatingRepository;
import com.packsport.rating.internal.service.PlayerCard;
import com.packsport.rating.internal.service.PlayerCardService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.ActiveProfiles;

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

    @Test
    void ratesEveryOtherPlayerInEachMatchWithAScore() {
        List<PlayerRating> all = ratings.findAll();
        List<MatchSummary> scored = matches.findWithScore();

        assertThat(scored).isNotEmpty();
        UUID alice = players.findAllIds().getFirst();
        MatchSummary latest = scored.getLast();
        // The scored demo matches have no guest: n players give n - 1 ratings each, except Alice
        // in the latest match, who still has it to rate (RG-04).
        for (MatchSummary match : scored) {
            int present = match.sides().size();
            int expected = present * (present - 1) - (match.equals(latest) ? present - 1 : 0);
            assertThat(all).filteredOn(rating -> rating.getMatchId().equals(match.id())).hasSize(expected);
        }
        assertThat(all).noneMatch(rating -> rating.getMatchId().equals(latest.id())
                && rating.getRaterId().equals(alice));
        assertThat(all).noneMatch(rating -> players.isGuest(rating.getRaterId()));
    }

    @Test
    void leavesTheLatestMatchLockedForAlice() {
        UUID alice = players.findAllIds().getFirst();

        PlayerCard card = cards.card(alice, "FOOTBALL").orElseThrow();

        assertThat(card.lock()).isNotNull();
        assertThat(card.lock().matchId()).isEqualTo(matches.findWithScore().getLast().id());
        assertThat(card.lock().rated()).isZero();
        assertThat(card.matchesRated()).isEqualTo(1);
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
