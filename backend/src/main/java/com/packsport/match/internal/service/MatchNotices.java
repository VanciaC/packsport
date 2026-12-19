package com.packsport.match.internal.service;

import com.packsport.match.MatchNotice;
import com.packsport.match.TeamRosters;
import com.packsport.match.internal.model.Match;
import com.packsport.match.internal.model.MatchInvitation;
import com.packsport.sport.Side;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Set;
import java.util.UUID;

/**
 * Publishes what a match now waits for from someone (#382), with who that is. Called inside the
 * service's transaction: the listeners hear it only once it commits, so a refused action pushes
 * nothing.
 */
@Component
class MatchNotices {

    private final ApplicationEventPublisher events;
    private final TeamRosters rosters;

    MatchNotices(ApplicationEventPublisher events, TeamRosters rosters) {
        this.events = events;
        this.rosters = rosters;
    }

    void invited(Collection<MatchInvitation> sent) {
        sent.forEach(invitation -> events.publishEvent(new MatchNotice.Invited(invitation.getMatchId(),
                invitation.getInvitedBy(), invitation.getPlayerId())));
    }

    /** {@code by} put these players in the match ({@link Match#noteAdded}). */
    void added(Match match, Collection<UUID> playerIds, UUID by, Instant now) {
        publish(new MatchNotice.Added(match.getId(), by, !match.isUpcoming(now), List.copyOf(playerIds)));
    }

    void opponentDeclared(Match match, TeamRosters.Roster team) {
        publish(new MatchNotice.OpponentDeclared(match.getId(), team.name(), team.managerIds()));
    }

    /** After a score: when it waits for side B's answer (#349), side B's managers give it. */
    void scoreRecorded(Match match, UUID enteredBy, Instant now) {
        if (match.isAwaitingScoreAnswer(now)) {
            publish(new MatchNotice.ScoreToConfirm(match.getId(), without(managers(match, Side.B), enteredBy)));
        }
    }

    /** A side contested the score or proposed another (#297): the other side answers. */
    void contested(Match match, Side from, UUID by) {
        Side other = from == Side.A ? Side.B : Side.A;
        publish(new MatchNotice.ScoreContested(match.getId(), without(managers(match, other), by)));
    }

    void statsAsked(Match match, Collection<UUID> playerIds) {
        playerIds.stream().distinct()
                .forEach(playerId -> events.publishEvent(new MatchNotice.StatsAsked(match.getId(), playerId)));
    }

    void statsDeclared(Match match, UUID playerId) {
        match.sideOf(playerId).ifPresent(side -> publish(
                new MatchNotice.StatsDeclared(match.getId(), playerId, without(managers(match, side), playerId))));
    }

    /** After stats were entered at {@code now}: a correction made then is the player's news (#373). */
    void statsRecorded(Match match, UUID playerId, Instant now) {
        match.statCorrectionOf(playerId)
                .filter(correction -> correction.getCorrectedAt().equals(now))
                .ifPresent(correction -> events.publishEvent(new MatchNotice.StatsCorrected(match.getId(), playerId)));
    }

    private Set<UUID> managers(Match match, Side side) {
        return match.managersOf(side,
                team -> rosters.find(team).map(TeamRosters.Roster::managerIds).orElse(List.of()));
    }

    private static List<UUID> without(Collection<UUID> recipients, UUID author) {
        return recipients.stream().distinct().filter(id -> !id.equals(author)).toList();
    }

    /** Nobody to tell, no event. */
    private void publish(MatchNotice notice) {
        if (!notice.recipientIds().isEmpty()) {
            events.publishEvent(notice);
        }
    }
}
