package com.packsport.cosmetic.internal.model;

import com.packsport.player.CardLooks.CardLayout;
import com.packsport.player.CardLooks.CardLook;
import com.packsport.player.CardLooks.CardSettings;
import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;

/** A card's look as columns, shared by the one a player wears and the ones they keep (#320). */
@Embeddable
class LookColumns {

    @Column(nullable = false)
    private String background;

    @Column(nullable = false)
    private String frame;

    @Column(nullable = false)
    private String accent;

    @Column(nullable = false)
    private String aura;

    @Column(name = "rating_shape", nullable = false)
    private String ratingShape;

    @Column(name = "rating_style", nullable = false)
    private String ratingStyle;

    @Column(name = "rating_number", nullable = false)
    private String ratingNumber;

    @Column(nullable = false)
    private int opacity;

    @Column(nullable = false)
    private boolean veil;

    @Column(nullable = false)
    private boolean crest;

    @Column(nullable = false)
    private boolean animated;

    @Column(name = "shirt_number", nullable = false)
    private int shirtNumber;

    @Column(name = "team_colour_1", nullable = false)
    private String teamColour1;

    @Column(name = "team_colour_2", nullable = false)
    private String teamColour2;

    @Column(name = "frame_dyed", nullable = false)
    private boolean frameDyed;

    @Column(nullable = false)
    private boolean trend;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private CardLayout layout;

    /** Required by JPA. Not meant to be called by application code. */
    protected LookColumns() {
    }

    LookColumns(CardLook look) {
        this.background = look.background();
        this.frame = look.frame();
        this.accent = look.accent();
        this.aura = look.aura();
        this.ratingShape = look.ratingShape();
        this.ratingStyle = look.ratingStyle();
        this.ratingNumber = look.ratingNumber();
        CardSettings settings = look.settings();
        this.opacity = settings.opacity();
        this.veil = settings.veil();
        this.crest = settings.crest();
        this.animated = settings.animated();
        this.shirtNumber = settings.shirtNumber();
        this.teamColour1 = settings.teamColour1();
        this.teamColour2 = settings.teamColour2();
        this.frameDyed = settings.frameDyed();
        this.trend = settings.trend();
        this.layout = settings.layout();
    }

    CardLook look() {
        return new CardLook(background, frame, accent, aura, ratingShape, ratingStyle, ratingNumber,
                new CardSettings(opacity, veil, crest, animated, shirtNumber, teamColour1, teamColour2, frameDyed,
                        trend, layout));
    }
}
