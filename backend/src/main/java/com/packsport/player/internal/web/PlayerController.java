package com.packsport.player.internal.web;

import com.packsport.player.internal.model.Player;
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

    /** At most this many players for a search: enough to pick one while typing. */
    static final int SEARCH_LIMIT = 20;

    /**
     * Every player, or with {@code q} the players with an account to add to a match (US-14):
     * a part of the nickname or real name ("zi"), or the start of a handle ("Zizou#K7"); at
     * most 20, by name. Guests are never found by a search.
     */
    @GetMapping
    List<PlayerResponse> list(@RequestParam(required = false) String q) {
        List<Player> found = q == null ? playerService.findAll() : playerService.search(q, SEARCH_LIMIT);
        return found.stream().map(PlayerResponse::from).toList();
    }

    @GetMapping("/{id}")
    ResponseEntity<PlayerResponse> get(@PathVariable UUID id) {
        return ResponseEntity.of(playerService.findById(id).map(PlayerResponse::from));
    }
}
