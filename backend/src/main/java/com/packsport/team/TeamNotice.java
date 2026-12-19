package com.packsport.team;

import java.util.List;
import java.util.UUID;

/**
 * What a team tells players (#382), published once the change is committed. The notification
 * module listens and pushes it.
 */
public sealed interface TeamNotice {

    /** A captain invited {@code playerId} into the team. */
    record Invited(UUID teamId, String teamName, UUID playerId) implements TeamNotice {
    }

    /**
     * A team challenged another: its members (guests included, who have no device) see it in
     * "Mes matchs".
     */
    record Challenged(UUID challengeId, String challengerName, String opponentName, List<UUID> recipientIds)
            implements TeamNotice {

        public Challenged {
            recipientIds = List.copyOf(recipientIds);
        }
    }
}
