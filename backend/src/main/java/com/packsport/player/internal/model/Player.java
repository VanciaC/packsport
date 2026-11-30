package com.packsport.player.internal.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.UUID;
import java.util.regex.Pattern;

/**
 * A player: someone with an account, or a guest added to a match (US-12).
 * <p>
 * A player has a nickname and a real name, at least one of the two (US-01). Players with
 * an account also have a 3-character tag, so their handle ({@code Zizou#K7Q}) is unique
 * even when nicknames are not. Guests have no tag.
 */
@Entity
@Table(name = "player")
public class Player {

    public static final int NICKNAME_MAX_LENGTH = 30;
    public static final int FULL_NAME_MAX_LENGTH = 60;
    public static final int TAG_LENGTH = 3;

    private static final Pattern TAG_FORMAT = Pattern.compile("[A-Z0-9]{" + TAG_LENGTH + "}");

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(length = NICKNAME_MAX_LENGTH)
    private String nickname;

    @Column(name = "full_name", length = FULL_NAME_MAX_LENGTH)
    private String fullName;

    /** Null for guests. */
    @Column(length = TAG_LENGTH)
    private String tag;

    /** True for a player added by a match creator, without an account (US-12). */
    @Column(nullable = false)
    private boolean guest;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    /** US-03: the profile photo, an image of the media module. Null when the player has none. */
    @Column(name = "photo_image_id")
    private UUID photoImageId;

    /** Required by JPA. Not meant to be called by application code. */
    protected Player() {
    }

    private Player(String nickname, String fullName, String tag, boolean guest) {
        this.nickname = normalize(nickname, NICKNAME_MAX_LENGTH, "Nickname");
        this.fullName = normalize(fullName, FULL_NAME_MAX_LENGTH, "Name");
        if (this.nickname == null && this.fullName == null) {
            throw new IllegalArgumentException("A nickname or a name is required");
        }
        this.tag = guest ? null : checkTag(tag);
        this.guest = guest;
        this.createdAt = Instant.now();
    }

    /**
     * A player with an account. The caller draws a tag that is free for this name.
     *
     * @param nickname null or blank when the player only gives their real name
     * @param fullName null or blank when the player only gives a nickname
     * @throws IllegalArgumentException if both are missing, one is too long, or the tag is malformed
     */
    public static Player withAccount(String nickname, String fullName, String tag) {
        return new Player(nickname, fullName, tag, false);
    }

    /**
     * A player without an account, added while entering a match. Matches and ratings
     * refer to them by id like any player, so claiming the profile later (US-52)
     * only attaches an account to this row.
     */
    public static Player guest(String name) {
        return new Player(null, name, null, true);
    }

    /** The name shown in the apps: the nickname, or the real name when there is none. */
    public String getDisplayName() {
        return nickname != null ? nickname : fullName;
    }

    /** {@code Zizou#K7Q} for a player with an account; just the name for a guest. */
    public String getHandle() {
        return tag == null ? getDisplayName() : getDisplayName() + "#" + tag;
    }

    public UUID getId() {
        return id;
    }

    /** Null when the player only gave their real name. */
    public String getNickname() {
        return nickname;
    }

    /** Null when the player only gave a nickname. */
    public String getFullName() {
        return fullName;
    }

    /** Null for guests. */
    public String getTag() {
        return tag;
    }

    public boolean isGuest() {
        return guest;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    /** Null when the player has no photo. */
    public UUID getPhotoImageId() {
        return photoImageId;
    }

    /**
     * Sets a new profile photo.
     *
     * @return the previous photo, for the caller to delete; null if there was none
     */
    public UUID changePhoto(UUID imageId) {
        UUID previous = photoImageId;
        photoImageId = imageId;
        return previous;
    }

    private static String checkTag(String tag) {
        if (tag == null || !TAG_FORMAT.matcher(tag).matches()) {
            throw new IllegalArgumentException("Tag must be " + TAG_LENGTH + " capital letters or digits, got " + tag);
        }
        return tag;
    }

    /** Blank becomes null (not given); otherwise trimmed and length-checked. */
    private static String normalize(String value, int maxLength, String field) {
        if (value == null || value.isBlank()) {
            return null;
        }
        String trimmed = value.strip();
        if (trimmed.length() > maxLength) {
            throw new IllegalArgumentException(field + " must be at most " + maxLength + " characters");
        }
        return trimmed;
    }
}
