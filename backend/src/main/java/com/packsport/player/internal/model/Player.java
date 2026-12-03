package com.packsport.player.internal.model;

import com.packsport.player.Sex;
import com.packsport.player.SexAlreadySetException;
import com.packsport.player.StrongFoot;
import org.hibernate.annotations.Fetch;
import org.hibernate.annotations.FetchMode;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.FetchType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.MapKeyColumn;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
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

    /** US-06: the name a deleted player keeps in the matches of the others. */
    public static final String DELETED_NAME = "Joueur supprimé";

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

    /** US-06: when the player deleted their account; null for everyone else. */
    @Column(name = "deleted_at")
    private Instant deletedAt;

    /** US-03: the profile photo, an image of the media module. Null when the player has none. */
    @Column(name = "photo_image_id")
    private UUID photoImageId;

    /** US-03: null until the player picks one. */
    @Enumerated(EnumType.STRING)
    @Column(name = "strong_foot")
    private StrongFoot strongFoot;

    /** #183: null while not defined. Set once, never changed afterwards. */
    @Enumerated(EnumType.STRING)
    @Column(name = "sex")
    private Sex sex;

    /**
     * US-03: the favourite position in each sport the player picked one for, sport code to
     * position code. Like a Laravel pivot table read as a key/value array: JPA loads and saves
     * the player_position rows with the player.
     * <p>
     * Loaded with the player (EAGER), not on first use: the API maps players to responses after
     * the transaction (open-in-view is off), where a lazy collection can't load any more. A few
     * rows per player; SUBSELECT loads them for a whole list of players in one query.
     */
    /** US-03: whether the card shows the favourite position; the choice is kept either way. */
    @Column(name = "show_position", nullable = false)
    private boolean showPosition = true;

    /** US-03: whether the card shows the strong foot; the choice is kept either way. */
    @Column(name = "show_strong_foot", nullable = false)
    private boolean showStrongFoot = true;

    /** US-25: whether the card shows how many times the player was man of the match. */
    @Column(name = "show_man_of_the_match", nullable = false)
    private boolean showManOfTheMatch = true;

    /** US-56: whether the card shows the atout; the choice is kept either way. */
    @Column(name = "show_atout", nullable = false)
    private boolean showAtout = true;

    /** US-56: the atout shown on the card of each sport, sport code to atout code. */
    @ElementCollection(fetch = FetchType.EAGER)
    @Fetch(FetchMode.SUBSELECT)
    @CollectionTable(name = "player_atout", joinColumns = @JoinColumn(name = "player_id"))
    @MapKeyColumn(name = "sport_code")
    @Column(name = "atout_code", nullable = false)
    private Map<String, String> atouts = new HashMap<>();

    @ElementCollection(fetch = FetchType.EAGER)
    @Fetch(FetchMode.SUBSELECT)
    @CollectionTable(name = "player_position", joinColumns = @JoinColumn(name = "player_id"))
    @MapKeyColumn(name = "sport_code")
    @Column(name = "position_code", nullable = false)
    private Map<String, String> positions = new HashMap<>();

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

    /**
     * A checked nickname, real name and tag (US-03), before it is given to a player: the caller
     * can check that its handle is free without touching the entity.
     */
    public record Identity(String nickname, String fullName, String tag) {

        /** The nickname, or the real name when there is none. */
        public String displayName() {
            return nickname != null ? nickname : fullName;
        }

        public String handle() {
            return displayName() + "#" + tag;
        }
    }

    /**
     * Same rules as at sign-up: at least one of the two names, each trimmed and not too long;
     * a tag of 3 capital letters or digits (lower case is turned upper).
     *
     * @throws IllegalArgumentException if both names are missing, one is too long, or the tag is malformed
     */
    public static Identity identity(String nickname, String fullName, String tag) {
        String checkedNickname = normalize(nickname, NICKNAME_MAX_LENGTH, "Nickname");
        String checkedFullName = normalize(fullName, FULL_NAME_MAX_LENGTH, "Name");
        if (checkedNickname == null && checkedFullName == null) {
            throw new IllegalArgumentException("A nickname or a name is required");
        }
        String checkedTag = checkTag(tag == null ? null : tag.strip().toUpperCase(Locale.ROOT));
        return new Identity(checkedNickname, checkedFullName, checkedTag);
    }

    /**
     * US-03: a new nickname, real name and tag. The caller checks that the handle is free.
     *
     * @throws IllegalStateException for a guest, who has no tag
     */
    public void changeIdentity(Identity identity) {
        if (guest) {
            throw new IllegalStateException("A guest has no identity to change");
        }
        this.nickname = identity.nickname();
        this.fullName = identity.fullName();
        this.tag = identity.tag();
    }

    /**
     * US-52: the guest takes back their profile with an account. The row stays the same, so
     * every match, stat and rating the guest had follows without a copy; it gets the names the
     * player typed and a tag, and stops being a guest. The caller checks that the handle is free.
     *
     * @throws IllegalStateException if the player is not a guest
     */
    public void claimAsAccountHolder(Identity identity) {
        if (!guest || deletedAt != null) {
            throw new IllegalStateException("Only a guest can be claimed");
        }
        this.guest = false;
        this.nickname = identity.nickname();
        this.fullName = identity.fullName();
        this.tag = identity.tag();
    }

    /** Null for guests. */
    public String getTag() {
        return tag;
    }

    /**
     * US-06: the player deleted their account. Everything personal goes: the row stays, nameless,
     * so the matches of the others keep their players, stats and the ratings given. It becomes a
     * guest called {@link #DELETED_NAME}, which no one can claim.
     *
     * @return the photo to delete, for the caller; null if there was none
     * @throws IllegalStateException if the player is a guest or already deleted
     */
    public UUID anonymize(Instant now) {
        if (guest) {
            throw new IllegalStateException("Only a player with an account can be deleted");
        }
        UUID photo = photoImageId;
        nickname = null;
        fullName = DELETED_NAME;
        tag = null;
        guest = true;
        photoImageId = null;
        strongFoot = null;
        sex = null;
        positions.clear();
        atouts.clear();
        showPosition = false;
        showStrongFoot = false;
        showAtout = false;
        showManOfTheMatch = false;
        deletedAt = now;
        return photo;
    }

    public boolean isDeleted() {
        return deletedAt != null;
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

    /** Null while not defined (#183). */
    public Sex getSex() {
        return sex;
    }

    /**
     * #183: the player says they are a man or a woman. Once said, it can no longer change, so
     * saying it again only succeeds with the same value (a retried request).
     *
     * @throws IllegalArgumentException if {@code sex} is null: "not defined" is the starting point,
     *                                  not a choice to make
     * @throws SexAlreadySetException   if another value was set before
     */
    public void declareSex(Sex sex) {
        if (sex == null) {
            throw new IllegalArgumentException("A sex is required: MAN or WOMAN");
        }
        if (this.sex != null && this.sex != sex) {
            throw new SexAlreadySetException();
        }
        this.sex = sex;
    }

    /** Null until the player picks one. */
    public StrongFoot getStrongFoot() {
        return strongFoot;
    }

    /** @param strongFoot null to remove it */
    public void changeStrongFoot(StrongFoot strongFoot) {
        this.strongFoot = strongFoot;
    }

    public boolean isShowPosition() {
        return showPosition;
    }

    public boolean isShowStrongFoot() {
        return showStrongFoot;
    }

    public boolean isShowAtout() {
        return showAtout;
    }

    public boolean isShowManOfTheMatch() {
        return showManOfTheMatch;
    }

    /** US-03, US-56: what the card shows. Hiding something keeps the choice for later. */
    public void changeCardDisplay(boolean showPosition, boolean showStrongFoot, boolean showAtout,
            Boolean showManOfTheMatch) {
        this.showPosition = showPosition;
        this.showStrongFoot = showStrongFoot;
        this.showAtout = showAtout;
        // Optional: an older app does not send it, the choice then stays as it is.
        if (showManOfTheMatch != null) {
            this.showManOfTheMatch = showManOfTheMatch;
        }
    }

    /** Sport code to atout code, for the sports the player picked an atout in. */
    public Map<String, String> getAtouts() {
        return Map.copyOf(atouts);
    }

    /**
     * Sets the atout of a sport's card. The caller checks that the player unlocked it.
     *
     * @param atoutCode null to remove it
     */
    public void changeAtout(String sportCode, String atoutCode) {
        if (atoutCode == null) {
            atouts.remove(sportCode);
        } else {
            atouts.put(sportCode, atoutCode);
        }
    }

    /** Sport code to position code, for the sports the player picked a position in. */
    public Map<String, String> getPositions() {
        return Map.copyOf(positions);
    }

    /**
     * Sets the favourite position in a sport. The caller checks that the sport offers it.
     *
     * @param positionCode null to remove it
     */
    public void changePosition(String sportCode, String positionCode) {
        if (positionCode == null) {
            positions.remove(sportCode);
        } else {
            positions.put(sportCode, positionCode);
        }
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
