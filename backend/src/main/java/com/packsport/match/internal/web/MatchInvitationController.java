package com.packsport.match.internal.web;

import com.packsport.match.TeamLooks;
import com.packsport.account.CurrentPlayer;
import com.packsport.match.internal.service.MatchInvitationClosedException;
import com.packsport.match.internal.service.MatchInvitationService;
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
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

/** Inviting a friend to a match, and answering an invitation (US-54, #86). */
@RestController
class MatchInvitationController {

    private final MatchInvitationService invitations;
    private final TeamLooks looks;

    MatchInvitationController(MatchInvitationService invitations, TeamLooks looks) {
        this.invitations = invitations;
        this.looks = looks;
    }

    /** @param side where the friend is invited */
    record InvitationResponse(UUID matchId, UUID playerId, String side, UUID invitedBy, Instant createdAt) {
    }

    /**
     * Invites a friend to a side. PUT: inviting twice changes nothing; another side moves the
     * invitation there.
     */
    @PutMapping("/api/matches/{matchId}/invitations/{playerId}")
    ResponseEntity<InvitationResponse> invite(
            @CurrentPlayer UUID inviterId,
            @PathVariable UUID matchId,
            @PathVariable UUID playerId,
            @Valid @RequestBody InviteToMatchRequest request) {
        return ResponseEntity.of(invitations.invite(matchId, inviterId, playerId, request.side())
                .map(invitation -> new InvitationResponse(invitation.getMatchId(), invitation.getPlayerId(),
                        invitation.getSide().name(), invitation.getInvitedBy(), invitation.getCreatedAt())));
    }

    /**
     * Invites a player who is not a friend, by their full handle ("Hugo#K7Q") (US-54, US-60).
     * Same answer as inviting a friend.
     */
    @PostMapping("/api/matches/{matchId}/invitations")
    ResponseEntity<InvitationResponse> inviteByHandle(
            @CurrentPlayer UUID inviterId,
            @PathVariable UUID matchId,
            @Valid @RequestBody InviteByHandleToMatchRequest request) {
        return ResponseEntity.of(invitations.inviteByHandle(matchId, inviterId, request.handle(), request.side())
                .map(invitation -> new InvitationResponse(invitation.getMatchId(), invitation.getPlayerId(),
                        invitation.getSide().name(), invitation.getInvitedBy(), invitation.getCreatedAt())));
    }

    /** The player who invited, or the creator, takes the invitation back. */
    @DeleteMapping("/api/matches/{matchId}/invitations/{playerId}")
    ResponseEntity<Void> cancel(
            @CurrentPlayer UUID byId, @PathVariable UUID matchId, @PathVariable UUID playerId) {
        return invitations.cancel(matchId, byId, playerId)
                ? ResponseEntity.noContent().build()
                : ResponseEntity.notFound().build();
    }

    /** The invitations the logged-in player can still answer, latest first. */
    @GetMapping("/api/me/match-invitations")
    List<ReceivedMatchInvitationResponse> received(@CurrentPlayer UUID playerId) {
        return invitations.invitationsOf(playerId).stream().map(ReceivedMatchInvitationResponse::from).toList();
    }

    /** Accepts: the player joins the side. Answers the match; 404 without an invitation. */
    @PutMapping("/api/me/match-invitations/{matchId}")
    ResponseEntity<MatchResponse> accept(@CurrentPlayer UUID playerId, @PathVariable UUID matchId) {
        return ResponseEntity.of(invitations.accept(matchId, playerId).map(match -> MatchResponse.from(match, looks)));
    }

    /** Declines: the spot is free again. 404 without an invitation. */
    @DeleteMapping("/api/me/match-invitations/{matchId}")
    ResponseEntity<Void> decline(@CurrentPlayer UUID playerId, @PathVariable UUID matchId) {
        return invitations.decline(matchId, playerId)
                ? ResponseEntity.noContent().build()
                : ResponseEntity.notFound().build();
    }

    /** Not the creator nor a player, not a friend, unknown handle, already in, side full. */
    @ExceptionHandler(IllegalArgumentException.class)
    ProblemDetail handleInvalid(IllegalArgumentException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, ex.getMessage());
    }

    /** The match is played: too late. */
    @ExceptionHandler(MatchInvitationClosedException.class)
    ProblemDetail handleClosed(MatchInvitationClosedException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, ex.getMessage());
    }
}
