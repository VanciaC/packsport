package com.packsport.match;

import java.util.List;
import java.util.UUID;

/**
 * What a match waits for from someone, as "Du nouveau !" shows it (#382), published once the change
 * is committed. The notification module listens and pushes it; the match module never knows who
 * listens.
 */
public sealed interface MatchNotice {

    UUID matchId();

    /** Who it is for: never the player who caused it. */
    List<UUID> recipientIds();

    /** {@code inviterId} invited the player to a match. */
    record Invited(UUID matchId, UUID inviterId, UUID playerId) implements MatchNotice {

        @Override
        public List<UUID> recipientIds() {
            return List.of(playerId);
        }
    }

    /**
     * {@code addedBy} put the recipients in a match without asking them: a friend recording it, the
     * manager of their team saying who played, an accepted challenge.
     *
     * @param played the match was already played when they were put in it (a recorded match)
     */
    record Added(UUID matchId, UUID addedBy, boolean played, List<UUID> recipientIds) implements MatchNotice {

        public Added {
            recipientIds = List.copyOf(recipientIds);
        }
    }

    /** #270: the team {@code teamName} was declared the opponent; its managers say who played. */
    record OpponentDeclared(UUID matchId, String teamName, List<UUID> recipientIds) implements MatchNotice {

        public OpponentDeclared {
            recipientIds = List.copyOf(recipientIds);
        }
    }

    /** #349: a score was entered against the recipients' team, which confirms or contests it. */
    record ScoreToConfirm(UUID matchId, List<UUID> recipientIds) implements MatchNotice {

        public ScoreToConfirm {
            recipientIds = List.copyOf(recipientIds);
        }
    }

    /** #297: the other team contested the score, or proposed another one: the recipients answer. */
    record ScoreContested(UUID matchId, List<UUID> recipientIds) implements MatchNotice {

        public ScoreContested {
            recipientIds = List.copyOf(recipientIds);
        }
    }

    /** #373: the manager of the player's side asks for their stats. */
    record StatsAsked(UUID matchId, UUID playerId) implements MatchNotice {

        @Override
        public List<UUID> recipientIds() {
            return List.of(playerId);
        }
    }

    /** #350: {@code playerId} declared their stats; the managers of their side accept or correct them. */
    record StatsDeclared(UUID matchId, UUID playerId, List<UUID> recipientIds) implements MatchNotice {

        public StatsDeclared {
            recipientIds = List.copyOf(recipientIds);
        }
    }

    /** #373: a manager entered other stats than the ones the player declared. */
    record StatsCorrected(UUID matchId, UUID playerId) implements MatchNotice {

        @Override
        public List<UUID> recipientIds() {
            return List.of(playerId);
        }
    }
}
