package com.packsport.sport.internal.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

import java.util.UUID;

/**
 * An "atout" a player can show on their card in this sport (US-56): "Le mur", "Le métronome"...
 * Starter atouts are open to everyone; the others will be unlocked by achievements (#56).
 */
@Entity
@Table(name = "sport_atout")
public class SportAtout {

    @Id
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "sport_id", nullable = false)
    private Sport sport;

    @Column(nullable = false)
    private String code;

    @Column(nullable = false)
    private String title;

    /** The position it suits, or null. */
    @Column(name = "position_code")
    private String positionCode;

    @Column(nullable = false)
    private boolean starter;

    @Column(name = "display_order", nullable = false)
    private int displayOrder;

    @Column(nullable = false)
    private boolean active;

    /** Required by JPA. Not meant to be called by application code. */
    protected SportAtout() {
    }

    public String getCode() {
        return code;
    }

    public String getTitle() {
        return title;
    }

    public String getPositionCode() {
        return positionCode;
    }

    public boolean isStarter() {
        return starter;
    }
}
