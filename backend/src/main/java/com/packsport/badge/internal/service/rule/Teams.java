package com.packsport.badge.internal.service.rule;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;

/** How long a player has been in their teams. */
final class Teams {

    private Teams() {
    }

    /** Whole months in the team they joined first, in Paris dates; 0 without a team. */
    static long longestMonths(PlayerRecord record) {
        LocalDate today = record.now().atZone(PlayerRecord.ZONE).toLocalDate();
        return record.teams().stream()
                .mapToLong(team -> ChronoUnit.MONTHS.between(team.joinedAt().atZone(PlayerRecord.ZONE).toLocalDate(),
                        today))
                .max()
                .orElse(0);
    }
}
