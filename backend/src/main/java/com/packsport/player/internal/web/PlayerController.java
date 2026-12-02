package com.packsport.player.internal.web;

import com.packsport.player.internal.service.PlayerService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

/** Players are created by signing up (account module) or as guests of a match (US-12). */
@RestController
@RequestMapping("/api/players")
class PlayerController {

    private final PlayerService playerService;

    PlayerController(PlayerService playerService) {
        this.playerService = playerService;
    }

    /** Every player. */
    @GetMapping
    List<PlayerResponse> list() {
        return playerService.findAll().stream().map(PlayerResponse::from).toList();
    }

    /**
     * The player with an account whose full handle is {@code handle} ("Zizou#K7Q", case ignored),
     * or 404. Only an exact handle finds someone who is not a friend (US-60): no search lists
     * every player with the same name. Guests are never found.
     */
    @GetMapping("/by-handle")
    ResponseEntity<PlayerResponse> byHandle(@RequestParam String handle) {
        return ResponseEntity.of(playerService.findByHandle(handle).map(PlayerResponse::from));
    }

    @GetMapping("/{id}")
    ResponseEntity<PlayerResponse> get(@PathVariable UUID id) {
        return ResponseEntity.of(playerService.findById(id).map(PlayerResponse::from));
    }
}
