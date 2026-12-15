package com.packsport.rating.internal.dev;

import com.packsport.TestcontainersConfiguration;
import com.packsport.match.MatchDirectory;
import com.packsport.match.MatchSummary;
import com.packsport.player.PlayerDirectory;
import com.packsport.rating.internal.model.TeamRating;
import com.packsport.rating.internal.repository.TeamRatingRepository;
import com.packsport.rating.internal.service.TeamRatingService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.ActiveProfiles;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

/** The {@code dev} profile runs the seeders when the context starts, on its own database. */
@SpringBootTest
@ActiveProfiles("dev")
@Import(TestcontainersConfiguration.class)
class DevTeamRatingSeederTest {

    @Autowired
    private TeamRatingRepository ratings;

    @Autowired
    private TeamRatingService teamRatings;

    @Autowired
    private MatchDirectory matches;

    @Autowired
    private PlayerDirectory players;

    @Test
    void everyPlayerRatesTheirSideSoBothSidesShowTheirCriteria() {
        List<TeamRating> all = ratings.findAll();
        assertThat(all).isNotEmpty();
        assertThat(all).noneMatch(rating -> players.isGuest(rating.getRaterId()));

        // Not the contested one (#297): its rating is not open.
        MatchSummary latest = matches.findWithScore().stream().filter(MatchSummary::isConfirmed).toList().getLast();
        var shown = teamRatings.forMatch(latest.id(), players.findAllIds().getFirst()).orElseThrow();
        assertThat(shown.sides()).allSatisfy(side -> {
            assertThat(side.raterCount()).isGreaterThanOrEqualTo(3);
            assertThat(side.scores()).isNotEmpty().allMatch(score -> score.isShown());
        });
    }
}
