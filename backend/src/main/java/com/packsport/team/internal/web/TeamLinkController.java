package com.packsport.team.internal.web;

import com.packsport.account.CurrentPlayer;
import com.packsport.team.internal.service.TeamInviteLinkService;
import com.packsport.team.internal.service.TeamService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

/**
 * Following a team's invitation link (US-08): the app opens /join/{token}, shows the team to
 * anyone, then the player signs up or logs in and joins. An unknown or turned-off link is a 404.
 */
@RestController
class TeamLinkController {

    private final TeamInviteLinkService inviteLinks;
    private final TeamService teamService;

    TeamLinkController(TeamInviteLinkService inviteLinks, TeamService teamService) {
        this.inviteLinks = inviteLinks;
        this.teamService = teamService;
    }

    /** The team a link leads to, open without an account (under /api/public). */
    @GetMapping("/api/public/team-links/{token}")
    ResponseEntity<TeamLinkResponse> preview(@PathVariable String token) {
        return ResponseEntity.of(inviteLinks.preview(token).map(TeamLinkResponse::from));
    }

    /**
     * The logged-in player joins the team as a member, at once. Joining again changes nothing.
     * Answers the team as the player now sees it.
     */
    @PostMapping("/api/team-links/{token}/join")
    ResponseEntity<TeamDetailsResponse> join(@CurrentPlayer UUID playerId, @PathVariable String token) {
        return ResponseEntity.of(inviteLinks.join(token, playerId)
                .map(team -> TeamDetailsResponse.from(teamService.details(team, playerId), playerId)));
    }

    /** A guest's token: a guest has no account to join with. */
    @ExceptionHandler(IllegalArgumentException.class)
    ProblemDetail handleBadRequest(IllegalArgumentException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, ex.getMessage());
    }
}
