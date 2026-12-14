package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.temporal.TemporalAdjusters;
import java.util.List;

/**
 * Spec §5, regularity: "Fidèle au poste", a match in each of 4 weeks in a row (Monday to
 * Sunday, in Paris time).
 */
@Component
public class LoyalBadge extends OneLevel {

    public LoyalBadge() {
        super("LOYAL", "Fidèle au poste", BadgeFamily.REGULARITY, "Jouer " + WEEKS + " semaines d’affilée");
    }

    static final int WEEKS = 4;

    @Override
    boolean earned(PlayerRecord record) {
        List<LocalDate> mondays = record.games().stream()
                .map(game -> game.playedAt().atZone(PlayerRecord.ZONE).toLocalDate()
                        .with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY)))
                .distinct()
                .sorted()
                .toList();
        int run = 0;
        for (int i = 0; i < mondays.size(); i++) {
            run = i > 0 && mondays.get(i - 1).plusWeeks(1).equals(mondays.get(i)) ? run + 1 : 1;
            if (run >= WEEKS) {
                return true;
            }
        }
        return false;
    }

    @Override
    public String atout() {
        return "LOYAL";
    }
}
