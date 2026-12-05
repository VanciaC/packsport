package com.packsport.team.internal.service;

import com.packsport.team.internal.model.Team;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

class ChallengeLineupTest {

    private static final UUID CAPTAIN = UUID.randomUUID();
    private static final Instant JOINED = Instant.parse("2026-11-01T10:00:00Z");

    @Test
    void theManagerPlaysFirstThenTheCaptainsThenTheOthersByArrival() {
        UUID first = UUID.randomUUID();
        UUID second = UUID.randomUUID();
        UUID manager = UUID.randomUUID();
        Team team = team("Les Bleus", "X4K", first, second, manager);

        assertThat(ChallengeLineup.players(team, manager, Set.of(), 8))
                .containsExactly(manager, CAPTAIN, first, second);
    }

    @Test
    void nobodyPlaysOnBothSidesAndASideStopsAtItsMaximum() {
        UUID shared = UUID.randomUUID();
        UUID other = UUID.randomUUID();
        UUID last = UUID.randomUUID();
        Team team = team("Les Bleus", "X4K", shared, other, last);

        assertThat(ChallengeLineup.players(team, CAPTAIN, Set.of(shared), 2)).containsExactly(CAPTAIN, other);
    }

    @Test
    void aManagerWhoLeftTheTeamDoesNotPlay() {
        UUID member = UUID.randomUUID();
        Team team = team("Les Bleus", "X4K", member);

        assertThat(ChallengeLineup.players(team, UUID.randomUUID(), Set.of(), 8)).containsExactly(CAPTAIN, member);
    }

    @Test
    void sidesAreNamedAfterTheirTeamsAndTellTwoNamesakesApartByTheirTags() {
        assertThat(ChallengeLineup.names(team("Les Bleus", "X4K"), team("FC Boulot", "B0T")))
                .containsExactly("Les Bleus", "FC Boulot");
        assertThat(ChallengeLineup.names(team("Les Bleus", "X4K"), team("les bleus", "K7Q")))
                .containsExactly("Les Bleus#X4K", "les bleus#K7Q");
    }

    @Test
    void aLongNameIsCutToTheMatchLimit() {
        // A team name has at most 30 characters, a match side too: the tag added to tell two
        // teams of the same name apart must not push it over.
        String thirty = "Les Bleus du mercredi soir P13";

        List<String> names = ChallengeLineup.names(team(thirty, "X4K"), team(thirty, "K7Q"));

        assertThat(ChallengeLineup.names(team(thirty, "X4K"), team("FC Boulot", "B0T")).get(0))
                .isEqualTo(thirty);
        assertThat(names.get(0)).hasSizeLessThanOrEqualTo(30).endsWith("#X4K");
        assertThat(names.get(1)).endsWith("#K7Q");
    }

    private static Team team(String name, String tag, UUID... members) {
        Team team = new Team("FOOTBALL", name, null, CAPTAIN, tag);
        for (int i = 0; i < members.length; i++) {
            team.addMember(members[i], JOINED.plusSeconds(60L * (i + 1)));
        }
        return team;
    }
}
