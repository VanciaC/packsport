package com.packsport.rating.internal.repository;

import com.packsport.rating.internal.model.ManOfTheMatchVote;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ManOfTheMatchVoteRepository extends JpaRepository<ManOfTheMatchVote, ManOfTheMatchVote.Key> {

    Optional<ManOfTheMatchVote> findByMatchIdAndVoterId(UUID matchId, UUID voterId);

    List<ManOfTheMatchVote> findByMatchId(UUID matchId);

    /** The votes of several matches at once: the card counts a player's titles over a period. */
    List<ManOfTheMatchVote> findByMatchIdIn(Collection<UUID> matchIds);

    /** US-06: every vote the player gave, for their export. */
    List<ManOfTheMatchVote> findByVoterId(UUID voterId);
}
