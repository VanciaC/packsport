package com.packsport.team.internal.dev;

import com.packsport.TestcontainersConfiguration;
import com.packsport.player.PlayerDirectory;
import com.packsport.team.internal.model.Team;
import com.packsport.team.internal.model.TeamColor;
import com.packsport.team.internal.repository.TeamRepository;
import com.packsport.team.internal.service.TeamChallengeService;
import com.packsport.team.internal.service.TeamService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.ActiveProfiles;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.tuple;

/** The {@code dev} profile runs the seeders when the context starts, on its own database. */
@SpringBootTest
@ActiveProfiles("dev")
@Import(TestcontainersConfiguration.class)
class DevTeamSeederTest {

    @Autowired
    private DevTeamSeeder seeder;

    @Autowired
    private TeamRepository teams;

    @Autowired
    private TeamService teamService;

    @Autowired
    private PlayerDirectory players;

    @Test
    void seedsTwoFootballTeamsLedByTheirCreator() {
        assertThat(teams.findAll())
                .hasSize(2)
                .allSatisfy(team -> {
                    assertThat(team.getSportCode()).isEqualTo("FOOTBALL");
                    assertThat(team.captainIds()).containsExactly(team.getCreatedBy());
                })
                .extracting(Team::getName, Team::getColor)
                .containsExactlyInAnyOrder(
                        tuple("Les Bleus du mercredi", TeamColor.BLUE),
                        tuple("FC Boulot", null));
    }

    @Test
    void faridInvitedAliceAndAliceInvitedBob() {
        UUID alice = players.findAllIds().get(0);
        UUID bob = players.findAllIds().get(1);

        assertThat(teamService.invitationsOf(alice))
                .extracting(invitation -> invitation.team().getName())
                .containsExactly("FC Boulot");
        assertThat(teamService.invitationsOf(bob))
                .extracting(invitation -> invitation.team().getName())
                .containsExactly("Les Bleus du mercredi");
    }

    @Test
    void lesBleusHasTwoOfAlicesFriendsAndAGuest() {
        List<UUID> ids = players.findAllIds();
        Team bleus = teams.findAll().stream()
                .filter(team -> team.getName().equals("Les Bleus du mercredi"))
                .findFirst().orElseThrow();

        List<UUID> members = bleus.getMembers().stream().map(member -> member.getPlayerId()).toList();
        assertThat(members).hasSize(4).startsWith(ids.get(0)).contains(ids.get(2), ids.get(3));
        assertThat(members).filteredOn(players::isGuest)
                .singleElement()
                .satisfies(guest -> assertThat(players.findProfile(guest).orElseThrow().displayName())
                        .isEqualTo("Tonton"));
    }

    @Autowired
    private TeamChallengeService challenges;

    @Test
    void faridChallengedLesBleusToAMatchNextWeek() {
        UUID alice = players.findAllIds().get(0);

        assertThat(challenges.received(alice))
                .singleElement()
                .satisfies(view -> {
                    assertThat(view.challenger().getName()).isEqualTo("FC Boulot");
                    assertThat(view.challenged().getName()).isEqualTo("Les Bleus du mercredi");
                    assertThat(view.challenge().getPlayedAt()).isAfter(Instant.now());
                });
    }

    @Test
    void doesNothingWhenTeamsExist() {
        seeder.run(new DefaultApplicationArguments());

        assertThat(teams.count()).isEqualTo(2);
    }
}
