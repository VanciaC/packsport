package com.packsport.player.internal.service;

import com.packsport.media.CropArea;
import com.packsport.media.ImageFormat;
import com.packsport.media.ImageLibrary;
import com.packsport.media.StoredImage;
import com.packsport.player.HandleTakenException;
import com.packsport.player.InvalidAtoutException;
import com.packsport.player.InvalidPositionException;
import com.packsport.player.Sex;
import com.packsport.player.StrongFoot;
import com.packsport.player.internal.model.Player;
import com.packsport.player.internal.repository.PlayerRepository;
import com.packsport.sport.SportCatalog;
import com.packsport.sport.SportConfig;
import com.packsport.sport.UnknownSportException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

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

    public PlayerService(PlayerRepository players, TagGenerator tags, ImageLibrary images, SportCatalog sports) {
        this.players = players;
        this.tags = tags;
        this.images = images;
        this.sports = sports;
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
     * Players with an account matching {@code query}: a part of the nickname or of the real
     * name, ignoring case, or a handle when it has a # ("Zizou#K7"). Empty for a blank query.
     *
     * @param limit at most this many, by display name
     */
    public List<Player> search(String query, int limit) {
        String text = query == null ? "" : query.strip();
        if (text.isEmpty()) {
            return List.of();
        }
        Pageable page = PageRequest.of(0, limit);
        int hash = text.indexOf('#');
        if (hash >= 0) {
            String tagPrefix = text.substring(hash + 1).strip().toUpperCase(Locale.ROOT);
            return players.searchByHandle(text.substring(0, hash).strip(), escapeLike(tagPrefix) + "%", page);
        }
        return players.searchByName("%" + escapeLike(text.toLowerCase(Locale.ROOT)) + "%", page);
    }

    /** A typed % or _ is a character, not a wildcard (PostgreSQL escapes with a backslash). */
    static String escapeLike(String text) {
        return text.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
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
     * US-56: sets or removes (null) the atout of the player's card in a sport. For now only the
     * starter atouts are unlocked; achievements will unlock the others (#56).
     *
     * @return false if no player has this id
     * @throws UnknownSportException  if the sport is not active
     * @throws InvalidAtoutException if the sport has no such atout or it is not unlocked
     */
    @Transactional
    public boolean changeAtout(UUID playerId, String sportCode, String atoutCode) {
        SportConfig sport = sports.findActive(sportCode).orElseThrow(() -> new UnknownSportException(sportCode));
        if (atoutCode != null) {
            SportConfig.Atout atout = sport.atout(atoutCode).orElseThrow(() ->
                    new InvalidAtoutException("Unknown atout " + atoutCode + " in " + sport.code()));
            if (!atout.starter()) {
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
