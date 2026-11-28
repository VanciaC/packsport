package com.packsport.player.internal.service;

import com.packsport.player.internal.model.Player;
import com.packsport.player.internal.repository.PlayerRepository;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Application service for players. Controllers go through this class,
 * never through the repository directly, so transactions live in one place.
 */
@Service
@Transactional(readOnly = true)
public class PlayerService {

    private final PlayerRepository players;

    public PlayerService(PlayerRepository players) {
        this.players = players;
    }

    @Transactional
    public Player register(String displayName) {
        return players.save(new Player(displayName));
    }

    public List<Player> findAll() {
        return players.findAll(Sort.by("createdAt", "id"));
    }

    public Optional<Player> findById(UUID id) {
        return players.findById(id);
    }

    public long count() {
        return players.count();
    }
}
