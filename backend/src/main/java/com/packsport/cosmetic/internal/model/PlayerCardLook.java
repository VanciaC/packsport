package com.packsport.cosmetic.internal.model;

import com.packsport.player.CardLooks.CardLook;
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
    }

    public CardLook look() {
        return new CardLook(background, frame, accent);
    }

    public String getSportCode() {
        return sportCode;
    }
}
