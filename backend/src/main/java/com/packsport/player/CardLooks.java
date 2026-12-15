package com.packsport.player;

import java.util.UUID;

/**
 * #300: how a player's card looks, from the rewards they picked. The cosmetic module implements
 * it, so the rating module that draws the card does not depend on it: it would be a cycle, as the
 * rewards come from the badges, which read the ratings.
 */
public interface CardLooks {

    /** The look of the player's card in a sport; {@link CardLook#CLASSIC} until they pick one. */
    CardLook of(UUID playerId, String sportCode);

    /** The codes of the three pieces; {@link #DEFAULT} for the one every card starts with. */
    record CardLook(String background, String frame, String accent) {

        public static final String DEFAULT = "CLASSIC";
        public static final CardLook CLASSIC = new CardLook(DEFAULT, DEFAULT, DEFAULT);
    }
}
