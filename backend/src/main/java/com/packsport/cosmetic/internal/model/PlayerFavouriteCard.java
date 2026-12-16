package com.packsport.cosmetic.internal.model;

import com.packsport.player.CardLooks.CardLook;
import jakarta.persistence.Column;
import jakarta.persistence.Embedded;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

/**
 * A card the player composed and keeps (US-67, #320): its look and its title. Like the look they
 * wear, it stays as chosen: a lost piece is replaced when it is read, and comes back with its badge.
 */
@Entity
@Table(name = "player_favourite_card")
public class PlayerFavouriteCard {

    /** How many cards a player keeps in a sport. */
    public static final int MAX = 12;

    @Id
    private UUID id;

    @Column(name = "player_id", nullable = false)
    private UUID playerId;

    @Column(name = "sport_code", nullable = false)
    private String sportCode;

    @Embedded
    private LookColumns look;

    @Column(name = "title_code")
    private String titleCode;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    /** Required by JPA. Not meant to be called by application code. */
    protected PlayerFavouriteCard() {
    }

    /** @param titleCode the atout's code; null for a card without a title */
    public PlayerFavouriteCard(UUID playerId, String sportCode, CardLook look, String titleCode, Instant createdAt) {
        this.id = UUID.randomUUID();
        this.playerId = playerId;
        this.sportCode = sportCode;
        this.look = new LookColumns(look);
        this.titleCode = titleCode;
        this.createdAt = createdAt;
    }

    public boolean is(CardLook otherLook, String otherTitle) {
        return look().equals(otherLook) && Objects.equals(titleCode, otherTitle);
    }

    public UUID getId() {
        return id;
    }

    public String getSportCode() {
        return sportCode;
    }

    public CardLook look() {
        return look.look();
    }

    public String getTitleCode() {
        return titleCode;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
