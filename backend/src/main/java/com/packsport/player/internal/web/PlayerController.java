package com.packsport.player.internal.web;

import com.packsport.player.internal.model.Player;
import com.packsport.player.internal.service.PlayerService;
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
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/players")
class PlayerController {

    private final PlayerService playerService;

    PlayerController(PlayerService playerService) {
        this.playerService = playerService;
    }

    @PostMapping
    ResponseEntity<PlayerResponse> create(@Valid @RequestBody CreatePlayerRequest request) {
        Player player = playerService.register(request.displayName());
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{id}")
                .buildAndExpand(player.getId())
                .toUri();
        return ResponseEntity.created(location).body(PlayerResponse.from(player));
    }

    @GetMapping
    List<PlayerResponse> list() {
        return playerService.findAll().stream()
                .map(PlayerResponse::from)
                .toList();
    }

    @GetMapping("/{id}")
    ResponseEntity<PlayerResponse> get(@PathVariable UUID id) {
        return ResponseEntity.of(playerService.findById(id).map(PlayerResponse::from));
    }

    /**
     * The entity enforces its own invariants (e.g. the trimmed name being blank).
     * Turn those violations into a 400 instead of a 500.
     */
    @ExceptionHandler(IllegalArgumentException.class)
    ProblemDetail handleInvalidArgument(IllegalArgumentException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, ex.getMessage());
    }
}
