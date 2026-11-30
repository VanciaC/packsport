package com.packsport.sport.internal.model;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.util.HashSet;
import java.util.List;
import java.util.Set;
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

    /** Month (1-12) whose 1st day starts a season (RG-18). */
    @Column(name = "season_start_month", nullable = false)
    private int seasonStartMonth;

    // Allowed players per side (US-13). A few numbers, always needed with the sport.
    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "sport_format", joinColumns = @JoinColumn(name = "sport_id"))
    @Column(name = "players_per_side", nullable = false)
    private Set<Integer> formats = new HashSet<>();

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

    public int getSeasonStartMonth() {
        return seasonStartMonth;
    }

    public boolean isActive() {
        return active;
    }

    /** Allowed players per side, smallest first. */
    public List<Integer> getFormats() {
        return formats.stream().sorted().toList();
    }
}
