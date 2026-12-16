package com.packsport.player;

import java.util.Collection;
import java.util.Map;
import java.util.UUID;

/**
 * #300: how a player's card looks, from the rewards they picked. The cosmetic module implements
 * it, so the rating module that draws the card does not depend on it: it would be a cycle, as the
 * rewards come from the badges, which read the ratings.
 */
public interface CardLooks {

    /** The look of the player's card in a sport; {@link CardLook#CLASSIC} until they pick one. */
    CardLook of(UUID playerId, String sportCode);

    /** The looks of several cards at once (#331), read together: one for each of the players. */
    Map<UUID, CardLook> ofPlayers(Collection<UUID> playerIds, String sportCode);

    /**
     * The codes of the pieces; {@link #DEFAULT} for the one every card starts with.
     *
     * @param accent      the colour of the whole card; the default keeps the one of its pieces
     * @param aura        the light around the card (#317); none by default
     * @param ratingShape the plate behind the overall rating
     * @param ratingStyle how that plate is filled; by default it follows the card
     * @param ratingNumber how the number itself is drawn (#336)
     */
    record CardLook(String background, String frame, String accent, String aura, String ratingShape,
            String ratingStyle, String ratingNumber, CardSettings settings) {

        public static final String DEFAULT = "CLASSIC";
        public static final CardLook CLASSIC = new CardLook(DEFAULT, DEFAULT, DEFAULT, DEFAULT, DEFAULT, DEFAULT,
                DEFAULT, CardSettings.CLASSIC);
    }

    /**
     * What the player sets on their card without unlocking anything (#317).
     *
     * @param opacity     how strong the background is, 10 to 100
     * @param veil        a dark veil between the background and the ratings
     * @param crest       the crest of the badge shown as the card's title
     * @param animated    false to keep the card still; a viewer who asked for reduced motion sees it
     *                    still anyway
     * @param shirtNumber written on the frame "Le Numéro 10", 1 to 99
     * @param teamColour1 the two colours of the aura "Couleurs de l'équipe", as {@code #RRGGBB}
     * @param frameDyed   the frame takes the card's colour instead of its own metal (#336); without a
     *                    colour picked, it changes nothing
     * @param trend       the change of the rating is written on the card (#336)
     * @param layout      where the photo and the overall rating sit (#338)
     */
    record CardSettings(int opacity, boolean veil, boolean crest, boolean animated, int shirtNumber,
            String teamColour1, String teamColour2, boolean frameDyed, boolean trend, CardLayout layout) {

        public static final CardSettings CLASSIC = new CardSettings(90, true, true, true, 10, "#4F8BFF", "#FF3B5C",
                false, true, CardLayout.PHOTO_RIGHT);
    }

    /** Where the photo sits on top of the card; the overall rating takes the room beside it. */
    enum CardLayout {
        PHOTO_RIGHT, PHOTO_CENTER, PHOTO_LEFT
    }
}
