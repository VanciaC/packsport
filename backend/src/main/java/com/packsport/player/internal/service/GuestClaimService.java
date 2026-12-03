package com.packsport.player.internal.service;

import com.packsport.player.GuestClaimLink;
import com.packsport.player.GuestClaimPreview;
import com.packsport.player.GuestMergeConflictException;
import com.packsport.player.GuestMerging;
import com.packsport.player.InvalidGuestClaimException;
import com.packsport.player.Sex;
import com.packsport.player.internal.model.GuestClaim;
import com.packsport.player.internal.model.Player;
import com.packsport.player.internal.repository.GuestClaimRepository;
import com.packsport.player.internal.repository.PlayerRepository;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Optional;
import java.util.UUID;

/**
 * Taking back a guest's profile (US-52). A match creator or a team captain makes a link for one
 * guest (the module that knows them checks they may); whoever opens it either creates their
 * account on the guest's row, or, already registered, merges the guest into their account. Either
 * way the matches, stats and ratings follow without a copy. The link works once, for 7 days.
 */
@Service
@Transactional(readOnly = true)
public class GuestClaimService {

    private static final int TOKEN_BYTES = 32;
    private static final SecureRandom RANDOM = new SecureRandom();

    private final GuestClaimRepository claims;
    private final PlayerRepository players;
    private final TagGenerator tags;
    private final ApplicationEventPublisher events;

    public GuestClaimService(GuestClaimRepository claims, PlayerRepository players, TagGenerator tags,
            ApplicationEventPublisher events) {
        this.claims = claims;
        this.players = players;
        this.tags = tags;
        this.events = events;
    }

    /**
     * A new link for this guest; the one made before stops working. The caller has checked that
     * {@code createdBy} may make it.
     *
     * @throws IllegalArgumentException if the player is unknown or not a guest
     */
    @Transactional
    public GuestClaimLink createLink(UUID guestId, UUID createdBy) {
        players.findById(guestId).filter(Player::isGuest)
                .orElseThrow(() -> new IllegalArgumentException("Only a guest's profile can be taken back"));
        String token = newToken();
        Instant now = Instant.now();
        GuestClaim claim = claims.findById(guestId)
                .map(existing -> {
                    existing.renew(hash(token), createdBy, now);
                    return existing;
                })
                .orElseGet(() -> claims.save(new GuestClaim(guestId, hash(token), createdBy, now)));
        return new GuestClaimLink(token, claim.getExpiresAt());
    }

    /** What the link's page shows. Empty if the link no longer works. */
    public Optional<GuestClaimPreview> preview(String token) {
        return usable(token).flatMap(claim -> players.findById(claim.getGuestId())
                .map(guest -> new GuestClaimPreview(guest.getDisplayName(),
                        players.findById(claim.getCreatedBy()).map(Player::getDisplayName).orElse(null),
                        claim.getExpiresAt())));
    }

    /**
     * Signing up through the link: the guest's row becomes the new player, with the names typed
     * and a tag free for them. The link is used up.
     *
     * @throws InvalidGuestClaimException if the link no longer works
     * @throws IllegalArgumentException   if both names are missing or one is too long
     * @throws IllegalStateException      if no free tag was found
     */
    @Transactional
    public Player claimWithNewAccount(String token, String nickname, String fullName, Sex sex) {
        GuestClaim claim = usable(token).orElseThrow(InvalidGuestClaimException::new);
        Player guest = players.findById(claim.getGuestId()).orElseThrow(InvalidGuestClaimException::new);
        for (int attempt = 0; attempt < PlayerService.MAX_TAG_ATTEMPTS; attempt++) {
            Player.Identity identity = Player.identity(nickname, fullName, tags.next());
            if (!players.existsByHandleForAnother(identity.displayName(), identity.tag(), guest.getId())) {
                guest.claimAsAccountHolder(identity);
                if (sex != null) {
                    guest.declareSex(sex);
                }
                claims.delete(claim);
                return guest;
            }
        }
        throw new IllegalStateException("No free tag found for " + nickname + " / " + fullName);
    }

    /**
     * A registered player opens the link: the guest is merged into their account. Each module
     * moves what it has of the guest ({@link GuestMerging}), then the guest's row is deleted.
     *
     * @throws InvalidGuestClaimException  if the link no longer works
     * @throws IllegalArgumentException    if the player is unknown or a guest
     * @throws GuestMergeConflictException if the guest and the player played the same match
     */
    @Transactional
    public void mergeInto(String token, UUID playerId) {
        GuestClaim claim = usable(token).orElseThrow(InvalidGuestClaimException::new);
        players.findById(playerId).filter(player -> !player.isGuest())
                .orElseThrow(() -> new IllegalArgumentException("Only a player with an account can take back a guest"));
        UUID guestId = claim.getGuestId();
        // Synchronous: the listeners run here, in this transaction. The match module checks
        // first and may refuse before anything is written.
        events.publishEvent(new GuestMerging(guestId, playerId));
        claims.deleteById(guestId);
        players.deleteById(guestId);
    }

    private Optional<GuestClaim> usable(String token) {
        if (token == null || token.isBlank()) {
            return Optional.empty();
        }
        Instant now = Instant.now();
        return claims.findByTokenHash(hash(token))
                .filter(claim -> claim.isUsable(now))
                .filter(claim -> players.findById(claim.getGuestId()).map(Player::isGuest).orElse(false));
    }

    /** Looked up by hash, so a copy of the database holds no usable link. */
    static String hash(String token) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 is always available", e);
        }
    }

    /** 32 random bytes, URL-safe, like the email links. */
    private static String newToken() {
        byte[] bytes = new byte[TOKEN_BYTES];
        RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }
}
