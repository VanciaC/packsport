package com.packsport.team.internal.dev;

import com.packsport.TestcontainersConfiguration;
import com.packsport.team.internal.model.Team;
import com.packsport.team.internal.model.TeamColor;
import com.packsport.team.internal.repository.TeamRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.ActiveProfiles;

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
    void doesNothingWhenTeamsExist() {
        seeder.run(new DefaultApplicationArguments());

        assertThat(teams.count()).isEqualTo(2);
    }
}
