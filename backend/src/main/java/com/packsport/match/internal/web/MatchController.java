package com.packsport.match.internal.web;

import com.packsport.match.TeamLooks;
import com.packsport.account.CurrentPlayer;
import com.packsport.match.internal.model.Match;
import com.packsport.match.MatchValidatedException;
import com.packsport.match.internal.service.MatchService;
import com.packsport.match.internal.service.NotMatchCreatorException;
import com.packsport.match.internal.service.UnknownPlayersException;
import com.packsport.sport.InvalidScoreException;
import com.packsport.sport.InvalidStatsException;
import com.packsport.sport.UnknownSportException;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.DeleteMapping;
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
@RequestMapping("/api/matches")
class MatchController {

    private final MatchService matchService;
    private final TeamLooks looks;

    MatchController(MatchService matchService, TeamLooks looks) {
        this.matchService = matchService;
        this.looks = looks;
    }

    /**
     * Records a match from "Enregistrer un match" (US-19, #269). Friends, team mates and guests
     * are in it at once; any other player chosen is invited to their side and joins if they
     * accept: their invitations are listed with the match in "Mes matchs".
     */
    @PostMapping
    ResponseEntity<MatchResponse> create(@CurrentPlayer UUID playerId, @Valid @RequestBody CreatePickupMatchRequest request) {
        Match match = matchService.createByPlayer(request.toCommand(playerId)).match();
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{id}")
                .buildAndExpand(match.getId())
                .toUri();
        return ResponseEntity.created(location).body(MatchResponse.from(match, looks));
    }

    @GetMapping("/{id}")
    ResponseEntity<MatchResponse> get(@PathVariable UUID id) {
        return ResponseEntity.of(matchService.findById(id).map(match -> MatchResponse.from(match, looks)));
    }

    /** Enters or replaces the final score (US-15). PUT: sending the same score twice changes nothing. */
    @PutMapping("/{id}/score")
    ResponseEntity<MatchResponse> recordScore(
            @CurrentPlayer UUID playerId, @PathVariable UUID id, @Valid @RequestBody RecordScoreRequest request) {
        return ResponseEntity.of(matchService.recordScore(id, request.toCommand(playerId)).map(match -> MatchResponse.from(match, looks)));
    }

    /**
     * Enters or replaces one player's stats (US-17), e.g. {@code {"GOALS": 2}}. Only after the
     * score, and only by the manager of the player's side.
     */
    @PutMapping("/{id}/players/{playerId}/stats")
    ResponseEntity<MatchResponse> recordPlayerStats(
            @CurrentPlayer UUID currentPlayerId,
            @PathVariable UUID id,
            @PathVariable UUID playerId,
            @Valid @RequestBody RecordPlayerStatsRequest request) {
        return ResponseEntity.of(matchService.recordPlayerStats(id, playerId, request.toCommand(currentPlayerId))
                .map(match -> MatchResponse.from(match, looks)));
    }

    /**
     * #350: the logged-in player declares their own stats, for the manager of their side to accept
     * or correct. Replaces what they declared before.
     */
    @PutMapping("/{id}/my-stats")
    ResponseEntity<MatchResponse> declareStats(
            @CurrentPlayer UUID playerId, @PathVariable UUID id, @Valid @RequestBody RecordPlayerStatsRequest request) {
        return ResponseEntity.of(matchService.declareStats(id, playerId, request.stats())
                .map(match -> MatchResponse.from(match, looks)));
    }

    /** #350: the manager of the player's side accepts their declaration: it becomes their stats. */
    @PostMapping("/{id}/players/{playerId}/stats/declaration/acceptance")
    ResponseEntity<MatchResponse> acceptDeclaration(
            @CurrentPlayer UUID currentPlayerId, @PathVariable UUID id, @PathVariable UUID playerId) {
        return ResponseEntity.of(matchService.acceptDeclaration(id, playerId, currentPlayerId)
                .map(match -> MatchResponse.from(match, looks)));
    }

    /** #350: the manager of the player's side turns their declaration down. */
    @DeleteMapping("/{id}/players/{playerId}/stats/declaration")
    ResponseEntity<MatchResponse> declineDeclaration(
            @CurrentPlayer UUID currentPlayerId, @PathVariable UUID id, @PathVariable UUID playerId) {
        return ResponseEntity.of(matchService.declineDeclaration(id, playerId, currentPlayerId)
                .map(match -> MatchResponse.from(match, looks)));
    }

    /**
     * #373: the manager of a side asks some of its players for their goals and assists ("Lui
     * demander"); each finds the request in "Mes matchs" and on the home page. 400 for a guest.
     */
    @PostMapping("/{id}/stat-requests")
    ResponseEntity<MatchResponse> askStats(
            @CurrentPlayer UUID currentPlayerId, @PathVariable UUID id, @Valid @RequestBody AskStatsRequest request) {
        return ResponseEntity.of(matchService.askStats(id, request.playerIds(), currentPlayerId)
                .map(match -> MatchResponse.from(match, looks)));
    }

    /** The logged-in player opened the match someone else put them in: no longer news. */
    @PostMapping("/{id}/added/seen")
    ResponseEntity<MatchResponse> seeAddition(@CurrentPlayer UUID playerId, @PathVariable UUID id) {
        return ResponseEntity.of(matchService.seeAddition(id, playerId)
                .map(match -> MatchResponse.from(match, looks)));
    }

    /** #373: the logged-in player saw that their declared stats were corrected: no longer news. */
    @PostMapping("/{id}/my-stats/correction/seen")
    ResponseEntity<MatchResponse> seeStatCorrection(@CurrentPlayer UUID playerId, @PathVariable UUID id) {
        return ResponseEntity.of(matchService.seeStatCorrection(id, playerId)
                .map(match -> MatchResponse.from(match, looks)));
    }

    /**
     * US-16: the creator validates the score; it can't change afterwards. The stats stay open
     * until the end of the rating window (#373).
     */
    @PostMapping("/{id}/validation")
    ResponseEntity<MatchResponse> validate(@CurrentPlayer UUID playerId, @PathVariable UUID id) {
        return ResponseEntity.of(matchService.validate(id, playerId).map(match -> MatchResponse.from(match, looks)));
    }

    /**
     * #269, "Me retirer de ce match": a player registered by a friend takes themselves out, until
     * the match is validated. 409 once validated, 400 for the creator or a player not in it.
     */
    @PostMapping("/{id}/withdrawal")
    ResponseEntity<MatchResponse> withdraw(@CurrentPlayer UUID playerId, @PathVariable UUID id) {
        return ResponseEntity.of(matchService.withdraw(id, playerId).map(match -> MatchResponse.from(match, looks)));
    }

    /**
     * US-16: the creator deletes the match, validated or not, with its players present, their
     * stats and the ratings given on it. 204, 403 for another player, 404 if unknown.
     */
    @DeleteMapping("/{id}")
    ResponseEntity<Void> delete(@CurrentPlayer UUID playerId, @PathVariable UUID id) {
        return matchService.delete(id, playerId)
                ? ResponseEntity.noContent().build()
                : ResponseEntity.notFound().build();
    }

    @ExceptionHandler(MatchValidatedException.class)
    ProblemDetail handleValidated(MatchValidatedException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, ex.getMessage());
    }

    @ExceptionHandler(NotMatchCreatorException.class)
    ProblemDetail handleNotCreator(NotMatchCreatorException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.FORBIDDEN, ex.getMessage());
    }

    /**
     * Match rules (side sizes, duplicates, who manages a side...), unknown sport or players,
     * impossible score or stats: the request is wrong.
     */
    @ExceptionHandler({IllegalArgumentException.class, UnknownSportException.class, InvalidScoreException.class,
            InvalidStatsException.class})
    ProblemDetail handleInvalidMatch(RuntimeException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, ex.getMessage());
    }

    @ExceptionHandler(UnknownPlayersException.class)
    ProblemDetail handleUnknownPlayers(UnknownPlayersException ex) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, ex.getMessage());
        problem.setProperty("unknownPlayerIds", ex.getPlayerIds());
        return problem;
    }
}
