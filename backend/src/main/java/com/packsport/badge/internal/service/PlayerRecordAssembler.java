package com.packsport.badge.internal.service;

import com.packsport.badge.internal.service.rule.PlayerRecord;
import com.packsport.friend.FriendDirectory;
import com.packsport.match.MatchDirectory;
import com.packsport.match.ValidatedMatch;
import com.packsport.rating.ManOfTheMatchDirectory;
import com.packsport.rating.RatingDirectory;
import com.packsport.rating.RatingFacts;
import com.packsport.team.TeamMemberships;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.OptionalDouble;
import java.util.UUID;

/** Gathers a {@link PlayerRecord} from the modules that hold the facts (#56). */
@Component
class PlayerRecordAssembler {

    /** Stat codes of the sports that count goals (football for the MVP). */
    static final String GOALS = "GOALS";
    static final String ASSISTS = "ASSISTS";

    private final MatchDirectory matches;
    private final ManOfTheMatchDirectory manOfTheMatch;
    private final RatingDirectory ratings;
    private final TeamMemberships teams;
    private final FriendDirectory friends;

    PlayerRecordAssembler(MatchDirectory matches, ManOfTheMatchDirectory manOfTheMatch, RatingDirectory ratings,
            TeamMemberships teams, FriendDirectory friends) {
        this.friends = friends;
        this.matches = matches;
        this.manOfTheMatch = manOfTheMatch;
        this.ratings = ratings;
        this.teams = teams;
    }

    @Transactional(readOnly = true)
    PlayerRecord assemble(UUID playerId, String sportCode, Instant now) {
        List<ValidatedMatch> played = matches.validatedPlayedBy(playerId, sportCode, now);
        Map<UUID, List<UUID>> winners = manOfTheMatch.winnersOf(played.stream().map(ValidatedMatch::matchId).toList());
        RatingFacts facts = ratings.factsOf(playerId, sportCode, now);
        List<PlayerRecord.Game> games = played.stream()
                .map(match -> {
                    RatingFacts.MatchRating rating = facts.byMatch().get(match.matchId());
                    return new PlayerRecord.Game(match.matchId(), match.playedAt(), match.location(),
                            match.goalsFor(), match.goalsAgainst(), match.result(), match.stat(GOALS),
                            match.stat(ASSISTS),
                            winners.getOrDefault(match.matchId(), List.of()).contains(playerId),
                            rating == null ? OptionalDouble.empty() : rating.overall(),
                            rating == null ? Map.of() : rating.categories(), match.teammateIds(),
                            facts.ratedMatchIds().contains(match.matchId()));
                })
                .toList();
        List<PlayerRecord.Team> memberships = teams.of(playerId, sportCode).stream()
                .map(team -> new PlayerRecord.Team(team.captain(), team.joinedAt(), team.verifiedMatches()))
                .toList();
        return new PlayerRecord(games, facts.distinctRaters(), facts.ratedMatchIds().size(), facts.selfGaps(),
                memberships, friends.friendIds(playerId).size(), now);
    }
}
