package com.packsport.player.internal;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

interface PlayerRepository extends JpaRepository<Player, UUID> {
}
