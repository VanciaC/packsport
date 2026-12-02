package com.packsport.team.internal.web;

import com.packsport.account.CurrentPlayer;
import com.packsport.team.internal.service.TeamService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

/** The logged-in player's teams and the invitations they received (#86). */
@RestController
class MyTeamsController {

    private final TeamService teamService;

    MyTeamsController(TeamService teamService) {
        this.teamService = teamService;
    }

    /** The teams the player belongs to, by name. */
    @GetMapping("/api/me/teams")
    List<TeamDetailsResponse> mine(@CurrentPlayer UUID playerId) {
        return teamService.findMine(playerId).stream()
                .map(details -> TeamDetailsResponse.from(details, playerId))
                .toList();
    }

    /** The invitations into a team not answered yet, latest first. */
    @GetMapping("/api/me/team-invitations")
    List<ReceivedTeamInvitationResponse> invitations(@CurrentPlayer UUID playerId) {
        return teamService.invitationsOf(playerId).stream().map(ReceivedTeamInvitationResponse::from).toList();
    }

    /** Accepts: the player joins the team as a member. 404 without an invitation. */
    @PutMapping("/api/me/team-invitations/{teamId}")
    ResponseEntity<TeamDetailsResponse> accept(@CurrentPlayer UUID playerId, @PathVariable UUID teamId) {
        return ResponseEntity.of(teamService.accept(teamId, playerId)
                .map(team -> TeamDetailsResponse.from(teamService.details(team, playerId), playerId)));
    }

    /** Declines. 404 without an invitation. */
    @DeleteMapping("/api/me/team-invitations/{teamId}")
    ResponseEntity<Void> decline(@CurrentPlayer UUID playerId, @PathVariable UUID teamId) {
        return teamService.decline(teamId, playerId)
                ? ResponseEntity.noContent().build()
                : ResponseEntity.notFound().build();
    }
}
