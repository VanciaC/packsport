package com.packsport.team.internal.model;

import com.packsport.match.MatchScheduler;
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
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Pattern;

/**
 * A team of players of one sport (US-07). The player who creates it becomes its
 * first captain, so a team is never without one.
 */
@Entity
@Table(name = "team")
public class Team {

    /**
     * The same as a match side's name, so a team keeps its whole name
     * in a match, and short enough to show in full in the apps. The column allows 50: names
     * written before the limit went down stay as they are until renamed.
     */
    public static final int NAME_MAX_LENGTH = MatchScheduler.SIDE_NAME_MAX_LENGTH;
    public static final int TAG_LENGTH = 3;

    private static final Pattern TAG_FORMAT = Pattern.compile("[A-Z0-9]{" + TAG_LENGTH + "}");

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "sport_code", nullable = false, updatable = false)
    private String sportCode;

    @Column(nullable = false, length = 50)
    private String name;

    /** With the name, the team's handle (US-53): "Les Bleus#X4K", unique without regard to case. */
    @Column(nullable = false, length = TAG_LENGTH)
    private String tag;

    @Enumerated(EnumType.STRING)
    private TeamColor color;

    /** The crest's image in the media module (#175); null without a crest. */
    @Column(name = "crest_image_id")
    private UUID crestImageId;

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
     * @param tag       3 capital letters or digits, free for this name (the service draws it)
     * @throws IllegalArgumentException if the sport or creator is missing, the name is blank or too
     *                                  long, or the tag is not 3 capital letters or digits
     */
    public Team(String sportCode, String name, TeamColor color, UUID createdBy, String tag) {
        if (sportCode == null || sportCode.isBlank()) {
            throw new IllegalArgumentException("Sport code must not be blank");
        }
        if (createdBy == null) {
            throw new IllegalArgumentException("Team creator must be set");
        }
        this.sportCode = sportCode;
        this.name = normalizeName(name);
        if (tag == null || !TAG_FORMAT.matcher(tag).matches()) {
            throw new IllegalArgumentException("Tag must be " + TAG_LENGTH + " capital letters or digits, got " + tag);
        }
        this.tag = tag;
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

    /** The team's captain (US-10); null only while an account deletion hands the team over. */
    public UUID captainId() {
        return members.stream()
                .filter(member -> member.getRole() == TeamRole.CAPTAIN)
                .map(TeamMember::getPlayerId)
                .findFirst()
                .orElse(null);
    }

    public boolean isMember(UUID playerId) {
        return members.stream().anyMatch(member -> member.getPlayerId().equals(playerId));
    }

    public boolean isCaptain(UUID playerId) {
        return roleOf(playerId).filter(role -> role == TeamRole.CAPTAIN).isPresent();
    }

    /** Captain or manager (US-10): may change the roster, the invitations and the team's look. */
    public boolean isManagedBy(UUID playerId) {
        return roleOf(playerId).filter(TeamRole::manages).isPresent();
    }

    /** The player's role; empty if they are not in the team. */
    public Optional<TeamRole> roleOf(UUID playerId) {
        return member(playerId).map(TeamMember::getRole);
    }

    private Optional<TeamMember> member(UUID playerId) {
        return members.stream().filter(member -> member.getPlayerId().equals(playerId)).findFirst();
    }

    /**
     * A player joins as a member (#86), after accepting an invitation.
     *
     * @throws IllegalArgumentException if they are already in the team
     */
    public void addMember(UUID playerId, Instant now) {
        if (!members.add(new TeamMember(playerId, TeamRole.MEMBER, now))) {
            throw new IllegalArgumentException("The player is already in the team");
        }
    }

    /**
     * Takes a member out of the team (US-10). The player keeps their past matches: a match has
     * its own copy of the line-ups.
     *
     * @return false if the player is not in the team
     * @throws IllegalArgumentException if the player is the captain
     */
    public boolean removeMember(UUID playerId) {
        if (isCaptain(playerId)) {
            throw new IllegalArgumentException("The captain cannot be removed from the team");
        }
        return members.removeIf(member -> member.getPlayerId().equals(playerId));
    }

    /**
     * A member leaves the team (US-10). They keep their past matches: a match has its own copy of
     * the line-ups.
     *
     * @return false if the player is not in the team
     * @throws CaptainMustHandOverException if they are the captain
     */
    public boolean leave(UUID playerId) {
        if (isCaptain(playerId)) {
            throw new CaptainMustHandOverException();
        }
        return members.removeIf(member -> member.getPlayerId().equals(playerId));
    }

    /**
     * The captain names a member manager, or makes a manager a member again (US-10).
     *
     * @param role MANAGER or MEMBER
     * @return false if the player is not in the team
     * @throws IllegalArgumentException if the role is CAPTAIN (the armband is handed over) or the
     *                                  player is the captain
     */
    public boolean changeRole(UUID playerId, TeamRole role) {
        if (role == TeamRole.CAPTAIN) {
            throw new IllegalArgumentException("The captain hands the armband over instead");
        }
        Optional<TeamMember> member = member(playerId);
        if (member.isEmpty()) {
            return false;
        }
        if (member.get().getRole() == TeamRole.CAPTAIN) {
            throw new IllegalArgumentException("The captain hands the armband over to change role");
        }
        replace(member.get(), role);
        return true;
    }

    /**
     * The captain hands the armband over to another member (US-10), who becomes captain; the
     * former captain stays as a manager.
     *
     * @return false if the player is not in the team
     * @throws IllegalArgumentException if they are the captain already
     */
    public boolean handOver(UUID playerId) {
        Optional<TeamMember> next = member(playerId);
        if (next.isEmpty()) {
            return false;
        }
        if (next.get().getRole() == TeamRole.CAPTAIN) {
            throw new IllegalArgumentException("The player is the captain already");
        }
        member(captainId()).ifPresent(captain -> replace(captain, TeamRole.MANAGER));
        replace(next.get(), TeamRole.CAPTAIN);
        return true;
    }

    // An element of the collection is replaced, never changed in place: Hibernate rewrites the row.
    private void replace(TeamMember member, TeamRole role) {
        members.remove(member);
        members.add(new TeamMember(member.getPlayerId(), role, member.getJoinedAt()));
    }

    /**
     * A captain renames the team (US-07); its tag stays, so the handle follows the name.
     *
     * @throws IllegalArgumentException if the name is blank or too long
     */
    public void rename(String newName) {
        this.name = normalizeName(newName);
    }

    /** A captain picks the team's colour (US-07); null for none. */
    public void changeColor(TeamColor newColor) {
        this.color = newColor;
    }

    /**
     * A captain sets the team's crest (#175).
     *
     * @param imageId the new crest's image, or null to take it off
     * @return the previous crest's image, for the caller to delete; null if there was none
     */
    public UUID changeCrest(UUID imageId) {
        UUID previous = crestImageId;
        this.crestImageId = imageId;
        return previous;
    }

    /** Null when the team has no crest. */
    public UUID getCrestImageId() {
        return crestImageId;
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

    public String getTag() {
        return tag;
    }

    /** The full handle, "Les Bleus#X4K" (US-53). */
    public String handle() {
        return name + "#" + tag;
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
