package com.packsport.cosmetic.internal.model;

import com.packsport.player.CardLooks.CardLook;
import com.packsport.player.CardLooks.CardSettings;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.util.UUID;

/**
 * The look a player picked for their card in a sport. It keeps the choice as made: a piece whose
 * badge was lost is replaced by the default one when the card is drawn, and comes back with it.
 */
@Entity
@Table(name = "player_card_look")
public class PlayerCardLook {

    @Id
    private UUID id;

    @Column(name = "player_id", nullable = false)
    private UUID playerId;

    @Column(name = "sport_code", nullable = false)
    private String sportCode;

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

    /** Required by JPA. Not meant to be called by application code. */
    protected PlayerCardLook() {
    }

    public PlayerCardLook(UUID playerId, String sportCode, CardLook look) {
        this.id = UUID.randomUUID();
        this.playerId = playerId;
        this.sportCode = sportCode;
        change(look);
    }

    public void change(CardLook look) {
        this.background = look.background();
        this.frame = look.frame();
        this.accent = look.accent();
        this.aura = look.aura();
        this.ratingShape = look.ratingShape();
        this.ratingStyle = look.ratingStyle();
        CardSettings settings = look.settings();
        this.opacity = settings.opacity();
        this.veil = settings.veil();
        this.crest = settings.crest();
        this.animated = settings.animated();
        this.shirtNumber = settings.shirtNumber();
        this.teamColour1 = settings.teamColour1();
        this.teamColour2 = settings.teamColour2();
    }

    public CardLook look() {
        return new CardLook(background, frame, accent, aura, ratingShape, ratingStyle,
                new CardSettings(opacity, veil, crest, animated, shirtNumber, teamColour1, teamColour2));
    }

    public String getSportCode() {
        return sportCode;
    }
}
