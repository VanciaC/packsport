package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

import java.time.LocalDate;

/**
 * Spec §5, collective: "Les inséparables", in the same team for 6 months.
 */
@Component
public class InseparableBadge extends OneLevel {

    public InseparableBadge() {
        super("INSEPARABLE", "Les inséparables", BadgeFamily.COLLECTIVE,
                "Rester " + MONTHS + " mois dans la même équipe");
    }

    static final int MONTHS = 6;

    @Override
    boolean earned(PlayerRecord record) {
        LocalDate today = record.now().atZone(PlayerRecord.ZONE).toLocalDate();
        return record.teams().stream().anyMatch(team ->
                !team.joinedAt().atZone(PlayerRecord.ZONE).toLocalDate().plusMonths(MONTHS).isAfter(today));
    }
}
