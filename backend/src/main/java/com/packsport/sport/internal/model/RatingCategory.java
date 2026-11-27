package com.packsport.sport.internal.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

import java.util.UUID;

/** A category players rate each other on, for one sport (spec §4.1). */
@Entity
@Table(name = "rating_category")
public class RatingCategory {

    @Id
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "sport_id", nullable = false)
    private Sport sport;

    @Column(nullable = false)
    private String code;

    @Column(nullable = false)
    private String name;

    @Column(name = "display_order", nullable = false)
    private int displayOrder;

    /** False for categories rated apart from the radar chart, like fair play. */
    @Column(name = "in_radar", nullable = false)
    private boolean inRadar;

    @Column(nullable = false)
    private boolean active;

    /** Required by JPA. Not meant to be called by application code. */
    protected RatingCategory() {
    }

    public UUID getId() {
        return id;
    }

    public Sport getSport() {
        return sport;
    }

    public String getCode() {
        return code;
    }

    public String getName() {
        return name;
    }

    public int getDisplayOrder() {
        return displayOrder;
    }

    public boolean isInRadar() {
        return inRadar;
    }

    public boolean isActive() {
        return active;
    }
}
