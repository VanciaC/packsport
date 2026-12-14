package com.packsport.player.internal.service;

import com.packsport.media.CropArea;
import com.packsport.media.ImageFormat;
import com.packsport.media.ImageLibrary;
import com.packsport.media.StoredImage;
import com.packsport.player.BadgeTitles;
import com.packsport.player.HandleTakenException;
import com.packsport.player.InvalidAtoutException;
import com.packsport.player.InvalidPositionException;
import com.packsport.player.PlayerDeleting;
import com.packsport.player.Sex;
import com.packsport.player.StrongFoot;
import com.packsport.player.UnlockedAtouts;
import com.packsport.player.internal.model.Player;
import com.packsport.player.internal.repository.GuestClaimRepository;
import com.packsport.player.internal.repository.PlayerRepository;
import com.packsport.sport.SportCatalog;
import com.packsport.sport.SportConfig;
import com.packsport.sport.UnknownSportException;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.UUID;

/**
 * Application service for players. Controllers go through this class,
 * never through the repository directly, so transactions live in one place.
 */
@Service
@Transactional(readOnly = true)
public class PlayerService {

    /** With 32,768 tags per name, hitting this many taken tags in a row means something is wrong. */
    static final int MAX_TAG_ATTEMPTS = 20;

    private final PlayerRepository players;
    private final TagGenerator tags;
    private final ImageLibrary images;
    private final SportCatalog sports;
    private final GuestClaimRepository guestClaims;
    private final ApplicationEventPublisher events;
    /**
     * Looked up when an atout is chosen, not at startup: the badge module that implements it reads
     * players through this module, so asking for it in the constructor would be a cycle.
     */
    private final ObjectProvider<UnlockedAtouts> unlockedAtouts;
    /** #307: the badges shown as titles, looked up late for the same reason. */
    private final ObjectProvider<BadgeTitles> badgeTitles;

    public PlayerService(PlayerRepository players, TagGenerator tags, ImageLibrary images, SportCatalog sports,
            GuestClaimRepository guestClaims, ApplicationEventPublisher events,
            ObjectProvider<UnlockedAtouts> unlockedAtouts, ObjectProvider<BadgeTitles> badgeTitles) {
        this.players = players;
        this.tags = tags;
        this.images = images;
        this.sports = sports;
        this.guestClaims = guestClaims;
        this.events = events;
        this.unlockedAtouts = unlockedAtouts;
        this.badgeTitles = badgeTitles;
    }

    /**
     * US-06: the other modules wipe what they hold first ({@link PlayerDeleting}, synchronous),
     * then the row is anonymized, the photo deleted and the guest links the player made dropped.
     *
     * @return false if there is no such player
     * @throws IllegalStateException if the player is a guest or already deleted
     */
    @Transactional
    public boolean delete(UUID playerId) {
        return players.findById(playerId).map(player -> {
            if (player.isGuest()) {
                throw new IllegalStateException("Only a player with an account can be deleted");
            }
            events.publishEvent(new PlayerDeleting(playerId));
            // The listeners clear the persistence context: the player loaded above is detached, and
            // a change to it would never be written. Load it again.
            Player current = players.findById(playerId).orElseThrow();
            UUID photo = current.anonymize(Instant.now());
            if (photo != null) {
                images.delete(photo);
            }
            guestClaims.deleteByCreatedBy(playerId);
            return true;
        }).orElse(false);
    }

    /**
     * Creates a player with an account (US-01), with a random tag free for their name.
     * The unique index on the handle stays the last guard if two sign-ups draw the
     * same tag at the same moment.
     *
     * @throws IllegalArgumentException if both names are missing or one is too long
     * @throws IllegalStateException    if no free tag was found
     */
    @Transactional
    public Player registerWithAccount(String nickname, String fullName, Sex sex) {
        for (int attempt = 0; attempt < MAX_TAG_ATTEMPTS; attempt++) {
            Player player = Player.withAccount(nickname, fullName, tags.next());
            if (sex != null) {
                player.declareSex(sex);
            }
            if (!players.existsByHandle(player.getDisplayName(), player.getTag())) {
                return players.save(player);
            }
        }
        throw new IllegalStateException("No free tag found for " + nickname + " / " + fullName);
    }

    /**
     * The player with an account whose full handle is {@code handle} ("Zizou#K7Q"), ignoring the
     * case and the spaces around each part. Only an exact handle finds someone: there is no
     * search that would list every "Hugo" of the app (US-60).
     *
     * @return empty for a missing, partial or unknown handle, or a guest's name
     */
    public Optional<Player> findByHandle(String handle) {
        if (handle == null) {
            return Optional.empty();
        }
        int hash = handle.lastIndexOf('#');
        if (hash < 0) {
            return Optional.empty();
        }
        String name = handle.substring(0, hash).strip();
        String tag = handle.substring(hash + 1).strip().toUpperCase(Locale.ROOT);
        if (name.isEmpty() || tag.length() != Player.TAG_LENGTH) {
            return Optional.empty();
        }
        return players.findByHandle(name, tag);
    }

    public List<Player> findAll() {
        return players.findAll(Sort.by("createdAt", "id"));
    }

    public Optional<Player> findById(UUID id) {
        return players.findById(id);
    }

    public long count() {
        return players.count();
    }

    /**
     * US-03: stores the upload as the player's photo and deletes the previous one. A rejected
     * upload changes nothing: the old photo stays.
     *
     * @param crop the area the player framed; null to crop around the center
     * @return the new photo's URL, or empty if no player has this id
     */
    @Transactional
    public Optional<String> changePhoto(UUID playerId, byte[] upload, CropArea crop) {
        return players.findById(playerId).map(player -> {
            StoredImage photo = images.store(upload, ImageFormat.PROFILE_PHOTO, crop);
            UUID previous = player.changePhoto(photo.id());
            if (previous != null) {
                images.delete(previous);
            }
            return photo.url();
        });
    }

    /**
     * #183: the player says they are a man or a woman, once.
     *
     * @return false if no player has this id
     * @throws IllegalArgumentException if {@code sex} is null
     * @throws com.packsport.player.SexAlreadySetException if another value was set before
     */
    @Transactional
    public boolean declareSex(UUID playerId, Sex sex) {
        return players.findById(playerId).map(player -> {
            player.declareSex(sex);
            return true;
        }).orElse(false);
    }

    /**
     * US-03: sets or removes (null) the player's strong foot.
     *
     * @return false if no player has this id
     */
    @Transactional
    public boolean changeStrongFoot(UUID playerId, StrongFoot strongFoot) {
        return players.findById(playerId).map(player -> {
            player.changeStrongFoot(strongFoot);
            return true;
        }).orElse(false);
    }

    /**
     * US-03, US-56: whether the card shows the favourite position, the strong foot and the atout.
     *
     * @return false if no player has this id
     */
    @Transactional
    public boolean changeCardDisplay(UUID playerId, boolean showPosition, boolean showStrongFoot,
            boolean showAtout, Boolean showManOfTheMatch) {
        return players.findById(playerId).map(player -> {
            player.changeCardDisplay(showPosition, showStrongFoot, showAtout, showManOfTheMatch);
            return true;
        }).orElse(false);
    }

    /**
     * US-03: changes the player's nickname, real name and tag. The new handle must be free among
     * the other players; the unique index stays the last guard if two players take it at the
     * same moment.
     *
     * @return the new handle, or empty if no player has this id
     * @throws IllegalArgumentException if a name or the tag breaks the rules of sign-up
     * @throws HandleTakenException     if another player has this name with this tag
     */
    @Transactional
    public Optional<String> changeIdentity(UUID playerId, String nickname, String fullName, String tag) {
        Player.Identity identity = Player.identity(nickname, fullName, tag);
        return players.findById(playerId).map(player -> {
            // Checked before the player changes: a query on a changed entity would first write it
            // (Hibernate's auto-flush), and the unique index would refuse it there.
            if (players.existsByHandleForAnother(identity.displayName(), identity.tag(), playerId)) {
                throw new HandleTakenException(identity.handle());
            }
            player.changeIdentity(identity);
            try {
                players.flush();
            } catch (DataIntegrityViolationException e) {
                // Another player took the same handle in the meantime.
                throw new HandleTakenException(identity.handle());
            }
            return player.getHandle();
        });
    }

    /**
     * US-56: sets or removes (null) the atout of the player's card in a sport: a starter atout,
     * open to everyone, or one the player unlocked with a badge (#56).
     *
     * @return false if no player has this id
     * @throws UnknownSportException  if the sport is not active
     * @throws InvalidAtoutException if the sport has no such atout or it is not unlocked
     */
    @Transactional
    public boolean changeAtout(UUID playerId, String sportCode, String atoutCode) {
        SportConfig sport = sports.findActive(sportCode).orElseThrow(() -> new UnknownSportException(sportCode));
        Optional<String> badge = BadgeTitles.badgeCode(atoutCode);
        if (badge.isPresent()) {
            // #307: a badge as the title, one the player unlocked.
            if (badgeTitles.getObject().of(playerId, sport.code(), badge.get()).isEmpty()) {
                throw new InvalidAtoutException("The badge " + badge.get() + " is not unlocked");
            }
        } else if (atoutCode != null) {
            SportConfig.Atout atout = sport.atout(atoutCode).orElseThrow(() ->
                    new InvalidAtoutException("Unknown atout " + atoutCode + " in " + sport.code()));
            if (!atout.starter() && !unlockedAtouts.getObject().of(playerId, sport.code()).contains(atout.code())) {
                throw new InvalidAtoutException("The atout " + atoutCode + " is not unlocked");
            }
        }
        return players.findById(playerId).map(player -> {
            player.changeAtout(sport.code(), atoutCode);
            return true;
        }).orElse(false);
    }

    /**
     * US-03: sets or removes (null) the player's favourite position in a sport.
     *
     * @return false if no player has this id
     * @throws UnknownSportException     if the sport is not active
     * @throws InvalidPositionException if the sport offers no such position
     */
    @Transactional
    public boolean changePosition(UUID playerId, String sportCode, String positionCode) {
        SportConfig sport = sports.findActive(sportCode).orElseThrow(() -> new UnknownSportException(sportCode));
        if (positionCode != null && !sport.hasPosition(positionCode)) {
            throw new InvalidPositionException(sport.code(), positionCode);
        }
        return players.findById(playerId).map(player -> {
            player.changePosition(sport.code(), positionCode);
            return true;
        }).orElse(false);
    }

    /** @return false if no player has this id */
    @Transactional
    public boolean removePhoto(UUID playerId) {
        return players.findById(playerId).map(player -> {
            UUID previous = player.changePhoto(null);
            if (previous != null) {
                images.delete(previous);
            }
            return true;
        }).orElse(false);
    }
}
