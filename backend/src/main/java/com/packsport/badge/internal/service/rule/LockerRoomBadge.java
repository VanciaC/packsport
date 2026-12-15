package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Spec §5, collective: the verified matches of the team that has the most, 15 to 300.
 */
@Component
public class LockerRoomBadge extends Levels {

    public LockerRoomBadge() {
        super("LOCKER_ROOM", "Cœur du vestiaire", BadgeFamily.COLLECTIVE, List.of(15, 30, 50, 100, 200, 300),
                count -> "Être dans une équipe à " + count + " matchs vérifiés");
    }

    @Override
    public int measure(PlayerRecord record) {
        return record.teams().stream().mapToInt(PlayerRecord.Team::verifiedMatches).max().orElse(0);
    }
}
