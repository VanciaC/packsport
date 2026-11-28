package com.packsport.team.internal.web;

import com.packsport.account.CurrentPlayer;
import com.packsport.sport.UnknownSportException;
import com.packsport.team.internal.model.Team;
import com.packsport.team.internal.service.TeamService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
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

    TeamController(TeamService teamService) {
        this.teamService = teamService;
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

    /** Unknown sport or creator, guest creator, invalid name: the request is wrong. */
    @ExceptionHandler({IllegalArgumentException.class, UnknownSportException.class})
    ProblemDetail handleInvalidTeam(RuntimeException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, ex.getMessage());
    }
}
