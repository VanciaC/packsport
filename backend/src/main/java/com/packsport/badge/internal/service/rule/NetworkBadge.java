package com.packsport.badge.internal.service.rule;

import com.packsport.badge.internal.model.BadgeFamily;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Collective: friends in the app, 5 to 100.
 */
@Component
public class NetworkBadge extends Levels {

    public NetworkBadge() {
        super("NETWORK", "Aimant à potes", BadgeFamily.COLLECTIVE, List.of(5, 10, 25, 50, 75, 100),
                count -> "Avoir " + plural(count, "ami", "amis") + " sur l’app");
    }

    @Override
    public int measure(PlayerRecord record) {
        return record.friends();
    }
}
