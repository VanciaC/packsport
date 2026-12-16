package com.packsport.cosmetic.internal.web;

import com.packsport.player.CardLooks.CardLayout;
import com.packsport.player.CardLooks.CardLook;
import com.packsport.player.CardLooks.CardSettings;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

/** What is left out goes back to its default: an app from before #317 sends only the first three. */
record CardLookRequest(@NotBlank String background, @NotBlank String frame, @NotBlank String accent,
        String aura, String ratingShape, String ratingStyle, String ratingNumber,
        @Valid CardSettingsRequest settings) {

    CardLook toLook() {
        return new CardLook(background, frame, accent, orDefault(aura, CardLook.DEFAULT),
                orDefault(ratingShape, CardLook.DEFAULT), orDefault(ratingStyle, CardLook.DEFAULT),
                orDefault(ratingNumber, CardLook.DEFAULT),
                settings == null ? CardSettings.CLASSIC : settings.toSettings());
    }

    /**
     * @param opacity     how strong the background is, in percent
     * @param shirtNumber for the frame "Le Numéro 10"
     * @param teamColour1 for the aura "Couleurs de l'équipe", as {@code #RRGGBB}
     */
    record CardSettingsRequest(@Min(10) @Max(100) Integer opacity, Boolean veil, Boolean crest, Boolean animated,
            @Min(1) @Max(99) Integer shirtNumber, @Pattern(regexp = COLOUR) String teamColour1,
            @Pattern(regexp = COLOUR) String teamColour2, Boolean frameDyed, Boolean trend,
            CardLayout layout) {

        private static final String COLOUR = "#[0-9A-Fa-f]{6}";

        CardSettings toSettings() {
            CardSettings start = CardSettings.CLASSIC;
            return new CardSettings(orDefault(opacity, start.opacity()), orDefault(veil, start.veil()),
                    orDefault(crest, start.crest()), orDefault(animated, start.animated()),
                    orDefault(shirtNumber, start.shirtNumber()), orDefault(teamColour1, start.teamColour1()),
                    orDefault(teamColour2, start.teamColour2()),
                    orDefault(frameDyed, start.frameDyed()), orDefault(trend, start.trend()),
                    orDefault(layout, start.layout()));
        }
    }

    static <T> T orDefault(T value, T start) {
        return value == null ? start : value;
    }
}
