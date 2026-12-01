package com.packsport.player.internal.service;

import com.packsport.media.CropArea;
import com.packsport.media.ImageFormat;
import com.packsport.media.ImageLibrary;
import com.packsport.media.StoredImage;
import com.packsport.player.internal.model.Player;
import com.packsport.player.internal.repository.PlayerRepository;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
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

    public PlayerService(PlayerRepository players, TagGenerator tags, ImageLibrary images) {
        this.players = players;
        this.tags = tags;
        this.images = images;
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
    public Player registerWithAccount(String nickname, String fullName) {
        for (int attempt = 0; attempt < MAX_TAG_ATTEMPTS; attempt++) {
            Player player = Player.withAccount(nickname, fullName, tags.next());
            if (!players.existsByHandle(player.getDisplayName(), player.getTag())) {
                return players.save(player);
            }
        }
        throw new IllegalStateException("No free tag found for " + nickname + " / " + fullName);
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
