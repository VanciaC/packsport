package com.packsport.player;

import com.packsport.media.CropArea;
import com.packsport.media.ImageLibrary;
import com.packsport.player.internal.model.Player;
import com.packsport.player.internal.repository.PlayerRepository;
import com.packsport.player.internal.service.GuestClaimService;
import com.packsport.player.internal.service.PlayerService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collection;
import java.util.HashMap;
import java.util.Map;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

/**
 * Public entry point of the player module for other modules,
 * which only refer to players by id.
 */
@Service
@Transactional(readOnly = true)
public class PlayerDirectory {

    public static final int NICKNAME_MAX_LENGTH = Player.NICKNAME_MAX_LENGTH;
    public static final int FULL_NAME_MAX_LENGTH = Player.FULL_NAME_MAX_LENGTH;

    private final PlayerRepository players;
    private final PlayerService playerService;
    private final GuestClaimService guestClaims;

    public PlayerDirectory(PlayerRepository players, PlayerService playerService, GuestClaimService guestClaims) {
        this.players = players;
        this.playerService = playerService;
        this.guestClaims = guestClaims;
    }

    /**
     * US-52: a new link to take back a guest's profile; the one made before stops working. The
     * caller checks that {@code createdBy} may make it (the match's creator, the team's captain).
     *
     * @throws IllegalArgumentException if the player is unknown or not a guest
     */
    @Transactional
    public GuestClaimLink createGuestClaim(UUID guestId, UUID createdBy) {
        return guestClaims.createLink(guestId, createdBy);
    }

    /** US-52: what a guest's link shows. Empty if it no longer works. */
    public Optional<GuestClaimPreview> previewGuestClaim(String token) {
        return guestClaims.preview(token);
    }

    /**
     * US-52: signing up through a guest's link. The guest's row becomes the new player, with
     * these names and a free tag, so their matches and ratings follow. Joins the caller's
     * transaction, like {@link #registerWithAccount(String, String, Sex)}.
     *
     * @throws InvalidGuestClaimException if the link no longer works
     * @throws IllegalArgumentException   if both names are missing or one is too long
     */
    @Transactional
    public PlayerProfile claimGuestWithAccount(String token, String nickname, String fullName, Sex sex) {
        return toProfile(guestClaims.claimWithNewAccount(token, nickname, fullName, sex));
    }

    /** Returns the given ids that match no player, in the order they were given. */
    public Set<UUID> findMissing(Collection<UUID> ids) {
        if (ids.isEmpty()) {
            return Set.of();
        }
        Set<UUID> missing = new LinkedHashSet<>(ids);
        missing.removeAll(players.findExistingIds(ids));
        return missing;
    }

    /**
     * Registers a guest: a player without an account, added by a match creator (US-12).
     * Joins the caller's transaction, so the guest disappears if the match is rejected.
     *
     * @return the new player's id
     * @throws IllegalArgumentException if the name is blank or too long
     */
    @Transactional
    public UUID registerGuest(String name) {
        return players.save(Player.guest(name)).getId();
    }

    /**
     * Registers a player with an account (US-01), with a random tag free for their name.
     * Joins the caller's transaction, so the player disappears if the account is rejected.
     *
     * @throws IllegalArgumentException if both names are missing or one is too long
     */
    @Transactional
    public PlayerProfile registerWithAccount(String nickname, String fullName) {
        return registerWithAccount(nickname, fullName, null);
    }

    /** Same, with the sex the player gave at sign-up (#183); null when not defined. */
    @Transactional
    public PlayerProfile registerWithAccount(String nickname, String fullName, Sex sex) {
        return toProfile(playerService.registerWithAccount(nickname, fullName, sex));
    }

    /**
     * #183: the player says they are a man or a woman, once (at sign-up, or later while not
     * defined).
     *
     * @return false if no player has this id
     * @throws IllegalArgumentException if {@code sex} is null
     * @throws SexAlreadySetException   if another value was set before
     */
    @Transactional
    public boolean declareSex(UUID playerId, Sex sex) {
        return playerService.declareSex(playerId, sex);
    }

    public Optional<PlayerProfile> findProfile(UUID id) {
        return players.findById(id).map(PlayerDirectory::toProfile);
    }

    /** The profiles of these players, by id; unknown ids are left out. */
    public Map<UUID, PlayerProfile> findProfiles(Collection<UUID> ids) {
        Map<UUID, PlayerProfile> profiles = new HashMap<>();
        players.findAllById(ids).forEach(player -> profiles.put(player.getId(), toProfile(player)));
        return profiles;
    }

    /**
     * The player with an account whose full handle is {@code handle} ("Zizou#K7Q"), ignoring case:
     * the only way to reach a player who is not a friend (US-60). Guests are never found.
     */
    public Optional<PlayerProfile> findByHandle(String handle) {
        return playerService.findByHandle(handle).map(PlayerDirectory::toProfile);
    }

    /** True if this id is a guest, a player without an account. False for unknown ids. */
    public boolean isGuest(UUID id) {
        return players.findById(id).map(Player::isGuest).orElse(false);
    }

    /** Returns the ids of all players, oldest first. */
    public List<UUID> findAllIds() {
        return players.findAllIdsOldestFirst();
    }

    /**
     * Sets a player's profile photo (US-03) from an upload, cropped square, and deletes the
     * previous one.
     *
     * @param crop the area the player framed; null to crop around the center
     * @return the new photo's URL, or empty if no player has this id
     * @throws com.packsport.media.InvalidImageException if the upload is not an accepted image
     */
    @Transactional
    public Optional<String> changePhoto(UUID playerId, byte[] upload, CropArea crop) {
        return playerService.changePhoto(playerId, upload, crop);
    }

    /**
     * Removes a player's profile photo. Nothing happens if they had none.
     *
     * @return false if no player has this id
     */
    @Transactional
    public boolean removePhoto(UUID playerId) {
        return playerService.removePhoto(playerId);
    }

    /**
     * Sets or removes (null) a player's strong foot (US-03).
     *
     * @return false if no player has this id
     */
    @Transactional
    public boolean changeStrongFoot(UUID playerId, StrongFoot strongFoot) {
        return playerService.changeStrongFoot(playerId, strongFoot);
    }

    /**
     * Sets or removes (null) a player's favourite position in a sport (US-03).
     *
     * @return false if no player has this id
     * @throws com.packsport.sport.UnknownSportException if the sport is not active
     * @throws InvalidPositionException                  if the sport offers no such position
     */
    @Transactional
    public boolean changePosition(UUID playerId, String sportCode, String positionCode) {
        return playerService.changePosition(playerId, sportCode, positionCode);
    }

    /**
     * Whether the card shows the favourite position, the strong foot (US-03) and the atout (US-56).
     *
     * @return false if no player has this id
     */
    @Transactional
    public boolean changeCardDisplay(UUID playerId, boolean showPosition, boolean showStrongFoot,
            boolean showAtout, Boolean showManOfTheMatch) {
        return playerService.changeCardDisplay(playerId, showPosition, showStrongFoot, showAtout, showManOfTheMatch);
    }

    /**
     * Changes a player's nickname, real name and tag (US-03).
     *
     * @return the new handle, or empty if no player has this id
     * @throws IllegalArgumentException if a name or the tag breaks the rules of sign-up
     * @throws HandleTakenException     if another player has this name with this tag
     */
    @Transactional
    public Optional<String> changeIdentity(UUID playerId, String nickname, String fullName, String tag) {
        return playerService.changeIdentity(playerId, nickname, fullName, tag);
    }

    /**
     * Sets or removes (null) the atout of a player's card in a sport (US-56): an atout code, or a badge
     * the player unlocked as {@code badge:CODE} ({@link BadgeTitles}, #307).
     *
     * @return false if no player has this id
     * @throws com.packsport.sport.UnknownSportException if the sport is not active
     * @throws InvalidAtoutException                     if the atout does not exist or is not unlocked
     */
    @Transactional
    public boolean changeAtout(UUID playerId, String sportCode, String atoutCode) {
        return playerService.changeAtout(playerId, sportCode, atoutCode);
    }

    /** US-06: whether the player deleted their account. False for an unknown id. */
    public boolean isDeleted(UUID id) {
        return players.findById(id).map(Player::isDeleted).orElse(false);
    }

    /**
     * US-06: the player deleted their account. {@link PlayerDeleting} goes first, synchronously in
     * this transaction, so each module wipes or keeps what it holds of them; then the player row is
     * anonymized and the photo deleted. The account module deletes the account itself.
     *
     * @return false if there is no such player
     * @throws IllegalStateException if the player is a guest or already deleted
     */
    @Transactional
    public boolean delete(UUID playerId) {
        return playerService.delete(playerId);
    }

    private static PlayerProfile toProfile(Player player) {
        return new PlayerProfile(player.getId(), player.getNickname(), player.getFullName(),
                player.getDisplayName(), player.getTag(), player.getHandle(), player.isGuest(),
                ImageLibrary.urlOf(player.getPhotoImageId()), player.getStrongFoot(), player.getPositions(),
                player.isShowPosition(), player.isShowStrongFoot(), player.getAtouts(), player.isShowAtout(),
                player.isShowManOfTheMatch(), player.getSex(), player.isDeleted());
    }
}
