package com.packsport.team.internal.web;

import com.packsport.account.CurrentPlayer;
import com.packsport.player.GuestClaimLink;
import com.packsport.sport.UnknownSportException;
import com.packsport.team.internal.model.Team;
import com.packsport.team.internal.service.NotCaptainException;
import com.packsport.team.internal.service.NotTeamManagerException;
import com.packsport.team.internal.service.TeamGuestClaimService;
import com.packsport.team.internal.service.TeamInviteLinkService;
import com.packsport.team.internal.service.TeamService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.net.URI;
import java.util.UUID;

@RestController
@RequestMapping("/api/teams")
class TeamController {

    private final TeamService teamService;
    private final TeamInviteLinkService inviteLinks;
    private final TeamGuestClaimService guestClaims;

    TeamController(TeamService teamService, TeamInviteLinkService inviteLinks, TeamGuestClaimService guestClaims) {
        this.teamService = teamService;
        this.inviteLinks = inviteLinks;
        this.guestClaims = guestClaims;
    }

    /** Creates a team; its creator becomes captain (US-07). */
    @PostMapping
    ResponseEntity<TeamResponse> create(@CurrentPlayer UUID playerId, @Valid @RequestBody CreateTeamRequest request) {
        Team team = teamService.create(request.toCommand(playerId));
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{id}")
                .buildAndExpand(team.getId())
                .toUri();
        return ResponseEntity.created(location).body(TeamResponse.from(team));
    }

    @GetMapping("/{id}")
    ResponseEntity<TeamResponse> get(@PathVariable UUID id) {
        return ResponseEntity.of(teamService.findById(id).map(TeamResponse::from));
    }

    /**
     * A captain invites one of their friends (#86). PUT: inviting twice changes nothing. Answers
     * the team as the captain sees it, the friend among the invited.
     */
    @PutMapping("/{id}/invitations/{playerId}")
    ResponseEntity<TeamDetailsResponse> invite(
            @CurrentPlayer UUID captainId, @PathVariable UUID id, @PathVariable UUID playerId) {
        return ResponseEntity.of(teamService.invite(id, captainId, playerId)
                .flatMap(invitation -> teamService.findById(id))
                .map(team -> TeamDetailsResponse.from(teamService.details(team, captainId), captainId)));
    }

    /**
     * A captain invites a player who is not a friend, by their full handle ("Hugo#K7Q") (US-08,
     * US-60). Answers the team as the captain sees it.
     */
    @PostMapping("/{id}/invitations")
    ResponseEntity<TeamDetailsResponse> inviteByHandle(
            @CurrentPlayer UUID captainId, @PathVariable UUID id, @Valid @RequestBody InviteByHandleRequest request) {
        return ResponseEntity.of(teamService.inviteByHandle(id, captainId, request.handle())
                .flatMap(invitation -> teamService.findById(id))
                .map(team -> TeamDetailsResponse.from(teamService.details(team, captainId), captainId)));
    }

    /**
     * A captain adds a guest, someone without the app, by name (US-12, US-52). Answers the team,
     * the guest among its members.
     */
    @PostMapping("/{id}/guests")
    ResponseEntity<TeamDetailsResponse> addGuest(
            @CurrentPlayer UUID captainId, @PathVariable UUID id, @Valid @RequestBody AddGuestRequest request) {
        return ResponseEntity.of(teamService.addGuest(id, captainId, request.name())
                .map(team -> TeamDetailsResponse.from(teamService.details(team, captainId), captainId)));
    }

    /**
     * A captain makes the link a guest of the team uses to take back their profile (US-52): valid
     * 7 days, single use; the one made before stops working. The token is shown this once: the app
     * opens /claim/{token}. Not a guest of the team: 400; not a captain: 403.
     */
    @PostMapping("/{id}/guests/{guestId}/claim-link")
    ResponseEntity<GuestClaimLink> guestClaimLink(
            @CurrentPlayer UUID captainId, @PathVariable UUID id, @PathVariable UUID guestId) {
        return ResponseEntity.of(guestClaims.claimLink(id, guestId, captainId));
    }

    /** A captain takes a member out of the team (US-10); a captain cannot be removed. */
    @DeleteMapping("/{id}/members/{playerId}")
    ResponseEntity<Void> removeMember(
            @CurrentPlayer UUID captainId, @PathVariable UUID id, @PathVariable UUID playerId) {
        return teamService.removeMember(id, captainId, playerId)
                ? ResponseEntity.noContent().build()
                : ResponseEntity.notFound().build();
    }

    /** A captain takes an invitation back. */
    @DeleteMapping("/{id}/invitations/{playerId}")
    ResponseEntity<Void> cancelInvitation(
            @CurrentPlayer UUID captainId, @PathVariable UUID id, @PathVariable UUID playerId) {
        return teamService.cancelInvitation(id, captainId, playerId)
                ? ResponseEntity.noContent().build()
                : ResponseEntity.notFound().build();
    }

    /**
     * A captain makes the team's invitation link, or a new one that kills the old (US-08). Answers
     * the team as the captain sees it, with the link's token.
     */
    @PostMapping("/{id}/invite-link")
    ResponseEntity<TeamDetailsResponse> renewInviteLink(@CurrentPlayer UUID captainId, @PathVariable UUID id) {
        return ResponseEntity.of(inviteLinks.renew(id, captainId)
                .map(team -> TeamDetailsResponse.from(teamService.details(team, captainId), captainId)));
    }

    /** A captain turns the team's invitation link off (US-08). 204 even if it had none. */
    @DeleteMapping("/{id}/invite-link")
    ResponseEntity<Void> disableInviteLink(@CurrentPlayer UUID captainId, @PathVariable UUID id) {
        return inviteLinks.disable(id, captainId)
                ? ResponseEntity.noContent().build()
                : ResponseEntity.notFound().build();
    }

    @ExceptionHandler({NotCaptainException.class, NotTeamManagerException.class})
    ProblemDetail handleNotCaptain(RuntimeException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.FORBIDDEN, ex.getMessage());
    }

    /**
     * Unknown sport or creator, guest creator, invalid name, not a friend, unknown handle, captain
     * removed: the request is wrong.
     */
    @ExceptionHandler({IllegalArgumentException.class, UnknownSportException.class})
    ProblemDetail handleInvalidTeam(RuntimeException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, ex.getMessage());
    }
}
