package com.packsport.match.internal.dev;

import com.packsport.TestcontainersConfiguration;
import com.packsport.match.internal.model.Match;
import com.packsport.match.internal.repository.MatchRepository;
import com.packsport.match.internal.service.MatchService;
import com.packsport.player.PlayerDirectory;
import com.packsport.sport.Side;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.ActiveProfiles;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

/** The {@code dev} profile runs the seeders when the context starts, on its own database. */
@SpringBootTest
@ActiveProfiles("dev")
@Import(TestcontainersConfiguration.class)
class DevMatchSeederTest {

    @Autowired
    private DevMatchSeeder seeder;

    @Autowired
    private MatchService matchService;

    @Autowired
    private MatchRepository matches;

    @Autowired
    private PlayerDirectory players;

    @Test
    void seedsPastFootballMatchesInTheDefaultFormat() {
        assertThat(matches.findAll())
                .hasSize(7)
                .allSatisfy(match -> {
                    assertThat(match.getSportCode()).isEqualTo("FOOTBALL");
                    assertThat(match.getPlayersPerSide()).isEqualTo(5);
                    assertThat(match.getPlayedAt()).isBefore(Instant.now());
                    assertThat(match.playerIds(Side.A)).hasSizeBetween(5, 6);
                    assertThat(match.playerIds(Side.B)).hasSizeBetween(5, 6);
                })
                .extracting(Match::getLocation)
                .containsExactlyInAnyOrder("Le Five Paris 19", "Le Five Lyon Gerland", "Soccer Park Villeurbanne",
                        "UrbanSoccer Vénissieux", "Le Five Paris 13", "UrbanSoccer Lyon", null);
    }

    @Test
    void entersScoresOnAllButTheLatestMatch() {
        assertThat(matches.findAll())
                .extracting(match -> match.score().isPresent())
                .containsExactlyInAnyOrder(true, true, true, true, true, true, false);
    }

    @Test
    void alicePlaysSixScoredMatchesOneLastSeasonAndTwoInTheLast30Days() {
        UUID alice = players.findAllIds().getFirst();
        Instant now = Instant.now();
        List<Match> hers = matches.findAll().stream()
                .filter(match -> match.score().isPresent() && match.attended(alice))
                .toList();

        assertThat(hers).hasSize(6);
        assertThat(hers).filteredOn(match -> match.getPlayedAt().isAfter(now.minus(Duration.ofDays(30)))).hasSize(2);
        assertThat(hers).filteredOn(match -> match.getPlayedAt().isBefore(now.minus(Duration.ofDays(95)))).hasSize(1);
    }

    @Test
    void entersGoalsMatchingTheScoreOfTheFirstMatch() {
        Match first = matches.findAll().stream()
                .filter(match -> "Le Five Paris 13".equals(match.getLocation()))
                .findFirst()
                .orElseThrow();

        assertThat(first.referentId(Side.B)).isNotNull();
        assertThat(first.statTotals().get(Side.A)).containsEntry("GOALS", 4);
        assertThat(first.statTotals().get(Side.B)).containsEntry("GOALS", 2);
    }

    @Test
    void doesNothingWhenMatchesExist() {
        seeder.run(new DefaultApplicationArguments());

        assertThat(matchService.count()).isEqualTo(7);
    }
}
