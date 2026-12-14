package com.packsport.match.internal.web;

import com.packsport.account.CurrentPlayer;
import com.packsport.match.TeamLooks;
import com.packsport.match.internal.model.Match;
import com.packsport.match.internal.service.NotOpponentManagerException;
import com.packsport.match.internal.service.OpponentTeamService;
import com.packsport.player.PlayerDirectory;
import com.packsport.player.PlayerProfile;
import com.packsport.sport.Side;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * #270: a team of the app invited as the opponent of a leisure match. Its captain and managers
 * see the requests, then accept, ticking who played among the team's members, or decline.
 */
@RestController
class OpponentTeamController {

    private final OpponentTeamService opponents;
    private final PlayerDirectory players;
    private final TeamLooks looks;

    OpponentTeamController(OpponentTeamService opponents, PlayerDirectory players, TeamLooks looks) {
        this.opponents = opponents;
        this.players = players;
        this.looks = looks;
    }

    /**
     * A request to answer.
     *
     * @param teamId        the team invited, one the player captains or manages
     * @param createdByName who recorded the match
     * @param answerBy      when the request expires
     */
    record OpponentRequestResponse(MatchResponse match, UUID teamId, String createdByName, Instant answerBy) {
    }

    /** @param playerIds the members of the team who played */
    record AcceptOpponentRequest(@NotNull @NotEmpty List<@NotNull UUID> playerIds) {
    }

    /** The requests the logged-in player can answer, latest played first. */
    @GetMapping("/api/me/opponent-requests")
    List<OpponentRequestResponse> requests(@CurrentPlayer UUID playerId) {
        List<Match> found = opponents.requestsFor(playerId);
        Map<UUID, PlayerProfile> creators = players.findProfiles(found.stream().map(Match::getCreatedBy).toList());
        return found.stream()
                .map(match -> new OpponentRequestResponse(MatchResponse.from(match, looks), match.teamId(Side.B),
                        creators.containsKey(match.getCreatedBy()) ? creators.get(match.getCreatedBy()).displayName() : null,
                        match.opponentAnswerBy().orElse(null)))
                .toList();
    }

    /** The team accepts: the players ticked join side B, and the match is "vérifié". */
    @PostMapping("/api/matches/{matchId}/opponent/accept")
    ResponseEntity<MatchResponse> accept(@CurrentPlayer UUID playerId, @PathVariable UUID matchId,
                                         @Valid @RequestBody AcceptOpponentRequest request) {
        return ResponseEntity.of(opponents.accept(matchId, playerId, request.playerIds())
                .map(match -> MatchResponse.from(match, looks)));
    }

    /** The team declines: side B becomes a side composed by hand under the same name. */
    @PostMapping("/api/matches/{matchId}/opponent/decline")
    ResponseEntity<MatchResponse> decline(@CurrentPlayer UUID playerId, @PathVariable UUID matchId) {
        return ResponseEntity.of(opponents.decline(matchId, playerId).map(match -> MatchResponse.from(match, looks)));
    }

    @ExceptionHandler(NotOpponentManagerException.class)
    ProblemDetail handleNotManager(NotOpponentManagerException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.FORBIDDEN, ex.getMessage());
    }

    /** No request open, a player not in the team, the wrong number of players. */
    @ExceptionHandler(IllegalArgumentException.class)
    ProblemDetail handleInvalid(IllegalArgumentException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, ex.getMessage());
    }
}
