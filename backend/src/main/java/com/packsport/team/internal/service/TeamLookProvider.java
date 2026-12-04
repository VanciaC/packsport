package com.packsport.team.internal.service;

import com.packsport.match.TeamLook;
import com.packsport.match.TeamLooks;
import com.packsport.media.ImageLibrary;
import com.packsport.team.internal.repository.TeamRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collection;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;
import java.util.stream.Collectors;

/** The crest and colour of teams, for the match pages and cards (#175). */
@Service
@Transactional(readOnly = true)
class TeamLookProvider implements TeamLooks {

    private final TeamRepository teams;

    TeamLookProvider(TeamRepository teams) {
        this.teams = teams;
    }

    @Override
    public Map<UUID, TeamLook> of(Collection<UUID> teamIds) {
        var ids = teamIds.stream().filter(Objects::nonNull).distinct().toList();
        if (ids.isEmpty()) {
            return Map.of();
        }
        return teams.findAllById(ids).stream().collect(Collectors.toMap(
                team -> team.getId(),
                team -> new TeamLook(ImageLibrary.urlOf(team.getCrestImageId()),
                        team.getColor() == null ? null : team.getColor().name())));
    }
}
