package com.packsport.team.internal.model;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

/**
 * A team of players of one sport (US-07). The player who creates it becomes its
 * first captain, so a team is never without one.
 */
@Entity
@Table(name = "team")
public class Team {

    public static final int NAME_MAX_LENGTH = 50;

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "sport_code", nullable = false, updatable = false)
    private String sportCode;

    @Column(nullable = false, length = NAME_MAX_LENGTH)
    private String name;

    @Enumerated(EnumType.STRING)
    private TeamColor color;

    @Column(name = "created_by", nullable = false, updatable = false)
    private UUID createdBy;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    // A team has a few dozen members at most, always shown with it: loaded eagerly.
    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "team_member", joinColumns = @JoinColumn(name = "team_id"))
    private Set<TeamMember> members = new HashSet<>();

    /** Required by JPA. Not meant to be called by application code. */
    protected Team() {
    }

    /**
     * @param color     null when the creator picks no colour
     * @param createdBy the player creating the team, who becomes its captain
     * @throws IllegalArgumentException if the sport or creator is missing, or the name is blank or too long
     */
    public Team(String sportCode, String name, TeamColor color, UUID createdBy) {
        if (sportCode == null || sportCode.isBlank()) {
            throw new IllegalArgumentException("Sport code must not be blank");
        }
        if (createdBy == null) {
            throw new IllegalArgumentException("Team creator must be set");
        }
        this.sportCode = sportCode;
        this.name = normalizeName(name);
        this.color = color;
        this.createdBy = createdBy;
        this.createdAt = Instant.now();
        members.add(new TeamMember(createdBy, TeamRole.CAPTAIN, createdAt));
    }

    /** Members sorted by join date, then id, so responses are stable. */
    public List<TeamMember> getMembers() {
        return members.stream()
                .sorted(Comparator.comparing(TeamMember::getJoinedAt).thenComparing(TeamMember::getPlayerId))
                .toList();
    }

    public List<UUID> captainIds() {
        return getMembers().stream()
                .filter(member -> member.getRole() == TeamRole.CAPTAIN)
                .map(TeamMember::getPlayerId)
                .toList();
    }

    public boolean isMember(UUID playerId) {
        return members.stream().anyMatch(member -> member.getPlayerId().equals(playerId));
    }

    public boolean isCaptain(UUID playerId) {
        return captainIds().contains(playerId);
    }

    /**
     * A player joins as a member (#86), after accepting a captain's invitation.
     *
     * @throws IllegalArgumentException if they are already in the team
     */
    public void addMember(UUID playerId, Instant now) {
        if (!members.add(new TeamMember(playerId, TeamRole.MEMBER, now))) {
            throw new IllegalArgumentException("The player is already in the team");
        }
    }

    /**
     * A captain takes a member out of the team (US-10). The player keeps their past matches: a
     * match has its own copy of the line-ups.
     *
     * @return false if the player is not in the team
     * @throws IllegalArgumentException if the player is a captain: a team always keeps one
     */
    public boolean removeMember(UUID playerId) {
        if (isCaptain(playerId)) {
            throw new IllegalArgumentException("A captain cannot be removed from the team");
        }
        return members.removeIf(member -> member.getPlayerId().equals(playerId));
    }

    public UUID getId() {
        return id;
    }

    public String getSportCode() {
        return sportCode;
    }

    public String getName() {
        return name;
    }

    /** Null when no colour was chosen. */
    public TeamColor getColor() {
        return color;
    }

    public UUID getCreatedBy() {
        return createdBy;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    private static String normalizeName(String name) {
        if (name == null || name.isBlank()) {
            throw new IllegalArgumentException("Team name must not be blank");
        }
        String trimmed = name.strip();
        if (trimmed.length() > NAME_MAX_LENGTH) {
            throw new IllegalArgumentException("Team name must be at most " + NAME_MAX_LENGTH + " characters");
        }
        return trimmed;
    }
}
