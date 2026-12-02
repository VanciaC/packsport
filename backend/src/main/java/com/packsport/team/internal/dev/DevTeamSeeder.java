package com.packsport.team.internal.dev;

import com.packsport.player.PlayerDirectory;
import com.packsport.team.internal.model.Team;
import com.packsport.team.internal.model.TeamColor;
import com.packsport.team.internal.service.CreateTeam;
import com.packsport.team.internal.service.TeamService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.UUID;

/**
 * Fills an empty local database with two demo football teams, each with its creator
 * as captain. Runs at startup with the {@code dev} profile only, after the account and friend
 * seeders. Then invitations (#86): Farid, captain of FC Boulot, has invited his friend Alice, the
 * demo login, who can accept or decline; Alice, captain of Les Bleus, has invited her friend Bob.
 * Les Bleus already has two of Alice's friends and a guest, Tonton, who has no app (US-52).
 */
@Component
@Profile("dev")
@Order(3)
class DevTeamSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DevTeamSeeder.class);

    private final TeamService teamService;
    private final PlayerDirectory playerDirectory;

    DevTeamSeeder(TeamService teamService, PlayerDirectory playerDirectory) {
        this.teamService = teamService;
        this.playerDirectory = playerDirectory;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (teamService.count() > 0) {
            log.info("Teams already exist, demo teams not seeded");
            return;
        }
        List<UUID> players = playerDirectory.findAllIds();
        if (players.size() < 6) {
            log.warn("Demo teams need 6 players, found {}: not seeded", players.size());
            return;
        }
        Team bleus = teamService.create(
                new CreateTeam("FOOTBALL", "Les Bleus du mercredi", TeamColor.BLUE, players.get(0)));
        // No colour: the apps show the default one.
        Team boulot = teamService.create(new CreateTeam("FOOTBALL", "FC Boulot", null, players.get(5)));
        // Only friends can be invited: skipped if the friend seeder did not run.
        try {
            teamService.invite(boulot.getId(), players.get(5), players.get(0));
            teamService.invite(bleus.getId(), players.get(0), players.get(1));
            for (UUID member : List.of(players.get(2), players.get(3))) {
                teamService.invite(bleus.getId(), players.get(0), member);
                teamService.accept(bleus.getId(), member);
            }
        } catch (IllegalArgumentException notFriends) {
            log.warn("Demo team invitations not seeded: {}", notFriends.getMessage());
        }
        teamService.addGuest(bleus.getId(), players.get(0), "Tonton");
        log.info("Seeded 2 demo teams");
    }
}
