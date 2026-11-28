package com.packsport.sport.internal.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.util.UUID;

/**
 * A sport available in PackSport. Rows are inserted by Flyway migrations,
 * so this entity has no public constructor.
 */
@Entity
@Table(name = "sport")
public class Sport {

    @Id
    private UUID id;

    @Column(nullable = false, unique = true)
    private String code;

    @Column(nullable = false)
    private String name;

    @Column(name = "players_per_side", nullable = false)
    private int playersPerSide;

    @Column(name = "max_substitutes", nullable = false)
    private int maxSubstitutes;

    @Column(nullable = false)
    private boolean active;

    /** Required by JPA. Not meant to be called by application code. */
    protected Sport() {
    }

    public UUID getId() {
        return id;
    }

    public String getCode() {
        return code;
    }

    public String getName() {
        return name;
    }

    public int getPlayersPerSide() {
        return playersPerSide;
    }

    public int getMaxSubstitutes() {
        return maxSubstitutes;
    }

    public boolean isActive() {
        return active;
    }
}
