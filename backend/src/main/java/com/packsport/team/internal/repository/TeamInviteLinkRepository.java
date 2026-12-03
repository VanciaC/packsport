package com.packsport.team.internal.repository;

import com.packsport.team.internal.model.TeamInviteLink;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

/** Keyed by the team: a team has one link at most. */
public interface TeamInviteLinkRepository extends JpaRepository<TeamInviteLink, UUID> {

    Optional<TeamInviteLink> findByToken(String token);
}
