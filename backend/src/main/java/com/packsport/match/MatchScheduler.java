package com.packsport.match;

import com.packsport.match.internal.model.Match;
import com.packsport.match.internal.service.CreatePickupMatch;
import com.packsport.match.internal.service.MatchService;
import com.packsport.match.internal.service.SideEntry;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.UUID;

/**
 * Sets up matches for the other modules (US-53): the team module calls it when a challenge is
 * accepted. Its public API, like {@link MatchDirectory} for reading; a Laravel package would
 * expose the same through a facade.
 */
@Service
public class MatchScheduler {

    public static final int SIDE_NAME_MAX_LENGTH = Match.SIDE_NAME_MAX_LENGTH;
    public static final int LOCATION_MAX_LENGTH = Match.LOCATION_MAX_LENGTH;

    private final MatchService matches;

    public MatchScheduler(MatchService matches) {
        this.matches = matches;
    }

    /**
     * Creates a match to come between two teams. Each side remembers its team, and is managed by
     * its referent. Its players are told they were put in it.
     *
     * @return the new match's id
     * @throws IllegalArgumentException if the format is not one of the sport's, a player is on both
     *                                  sides, a side is too big, or the sides share a name
     */
    public UUID scheduleTeamMatch(TeamMatch match) {
        return matches.createForTeams(new CreatePickupMatch(match.sportCode(), match.playedAt(), match.location(),
                match.centerId(), match.playersPerSide(), null, match.createdBy(), side(match.sideA()), side(match.sideB())))
                .getId();
    }

    private static SideEntry side(TeamMatch.Side side) {
        return new SideEntry(side.name(), side.playerIds(), List.of(), side.referentId(), side.teamId());
    }
}
