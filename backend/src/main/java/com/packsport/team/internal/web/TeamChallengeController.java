package com.packsport.team.internal.web;

import com.packsport.account.CurrentPlayer;
import com.packsport.sport.UnknownSportException;
import com.packsport.team.internal.model.ChallengeClosedException;
import com.packsport.team.internal.service.NotTeamMemberException;
import com.packsport.team.internal.service.TeamChallengeService;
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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

/**
 * Challenges between teams (US-53): finding the team to challenge by a full handle, sending a
 * challenge, and answering one.
 */
@RestController
class TeamChallengeController {

    private final TeamChallengeService challenges;
    private final TeamService teams;

    TeamChallengeController(TeamChallengeService challenges, TeamService teams) {
        this.challenges = challenges;
        this.teams = teams;
    }

    /**
     * The teams a full handle leads to: the team "Les Bleus#X4K", then the teams of the player
     * "Hugo#K7Q". Never a part of a name; empty when nothing matches.
     */
    @GetMapping("/api/teams/by-handle")
    List<TeamSummaryResponse> byHandle(@RequestParam String handle) {
        return teams.findByHandle(handle).stream().map(TeamSummaryResponse::from).toList();
    }

    /** A member of the team challenges another team to a match to come. 404 if the team does not exist. */
    @PostMapping("/api/teams/{teamId}/challenges")
    ResponseEntity<ChallengeResponse> send(@CurrentPlayer UUID playerId, @PathVariable UUID teamId,
            @Valid @RequestBody SendChallengeRequest request) {
        return challenges.send(request.toCommand(teamId, playerId))
                .map(view -> ResponseEntity.status(HttpStatus.CREATED).body(ChallengeResponse.from(view)))
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/api/me/challenges")
    ChallengesResponse mine(@CurrentPlayer UUID playerId) {
        return new ChallengesResponse(
                challenges.received(playerId).stream().map(ChallengeResponse::from).toList(),
                challenges.sent(playerId).stream().map(ChallengeResponse::from).toList());
    }

    /** A member of the challenged team accepts: the answer gives the new match's id. */
    @PutMapping("/api/me/challenges/{id}")
    ResponseEntity<ChallengeResponse> accept(@CurrentPlayer UUID playerId, @PathVariable UUID id) {
        return ResponseEntity.of(challenges.accept(id, playerId).map(ChallengeResponse::from));
    }

    /** Declined by the challenged team, or taken back by the challenging team. 204, or 404. */
    @DeleteMapping("/api/me/challenges/{id}")
    ResponseEntity<Void> decline(@CurrentPlayer UUID playerId, @PathVariable UUID id) {
        return challenges.decline(id, playerId)
                ? ResponseEntity.noContent().build()
                : ResponseEntity.notFound().build();
    }

    @ExceptionHandler({IllegalArgumentException.class, UnknownSportException.class})
    ProblemDetail handleBadRequest(RuntimeException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, ex.getMessage());
    }

    @ExceptionHandler(NotTeamMemberException.class)
    ProblemDetail handleNotMember(NotTeamMemberException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.FORBIDDEN, ex.getMessage());
    }

    @ExceptionHandler(ChallengeClosedException.class)
    ProblemDetail handleClosed(ChallengeClosedException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, ex.getMessage());
    }
}
