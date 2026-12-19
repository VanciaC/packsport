package com.packsport.friend.internal.service;

import com.packsport.friend.FriendNotice;
import com.packsport.friend.FriendStatus;
import com.packsport.friend.internal.model.Friendship;
import com.packsport.friend.internal.repository.FriendshipRepository;
import com.packsport.player.PlayerDirectory;
import com.packsport.player.PlayerProfile;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.function.Predicate;

/**
 * Friend requests and friendships (#86). Asking someone who already asked you accepts their
 * request: both wanted it. Only players with an account have friends: a guest has no app.
 */
@Service
@Transactional(readOnly = true)
public class FriendService {

    private final FriendshipRepository friendships;
    private final PlayerDirectory players;
    private final ApplicationEventPublisher events;

    public FriendService(FriendshipRepository friendships, PlayerDirectory players, ApplicationEventPublisher events) {
        this.friendships = friendships;
        this.players = players;
        this.events = events;
    }

    /**
     * Asks {@code otherId} to be friends, or accepts their request. Asking twice changes nothing.
     *
     * @return where the two stand now: REQUESTED, or FRIEND
     * @throws IllegalArgumentException if the other player is unknown, a guest, or the player themselves
     */
    @Transactional
    public FriendStatus request(UUID playerId, UUID otherId) {
        checkCanBeFriends(playerId, otherId);
        Instant now = Instant.now();
        return friendships.findPair(playerId, otherId)
                .map(existing -> {
                    if (!existing.isAccepted() && existing.getAddresseeId().equals(playerId)) {
                        // Managed entity: written at commit.
                        existing.accept(playerId, now);
                        // #382: published now, heard once the transaction commits.
                        events.publishEvent(new FriendNotice.Accepted(playerId, existing.getRequesterId()));
                    }
                    return statusFor(existing, playerId);
                })
                .orElseGet(() -> {
                    Friendship asked = friendships.save(new Friendship(playerId, otherId, now));
                    events.publishEvent(new FriendNotice.Requested(playerId, otherId));
                    return statusFor(asked, playerId);
                });
    }

    /**
     * Ends any link with {@code otherId}: declines their request, cancels the player's own, or
     * ends the friendship. Their team and match invitations already sent stay.
     *
     * @return false if there was no link
     */
    @Transactional
    public boolean remove(UUID playerId, UUID otherId) {
        return friendships.findPair(playerId, otherId)
                .map(existing -> {
                    friendships.delete(existing);
                    return true;
                })
                .orElse(false);
    }

    public FriendStatus status(UUID playerId, UUID otherId) {
        return friendships.findPair(playerId, otherId)
                .map(existing -> statusFor(existing, playerId))
                .orElse(FriendStatus.NONE);
    }

    public long count() {
        return friendships.count();
    }

    /** The player's friends, the requests they received, then the ones they sent. */
    public Friends list(UUID playerId) {
        List<Friendship> all = friendships.findAllOf(playerId);
        Map<UUID, PlayerProfile> profiles = players.findProfiles(
                all.stream().map(friendship -> friendship.other(playerId)).toList());
        return new Friends(
                profilesOf(all, playerId, profiles, Friendship::isAccepted),
                profilesOf(all, playerId, profiles,
                        friendship -> !friendship.isAccepted() && friendship.getAddresseeId().equals(playerId)),
                profilesOf(all, playerId, profiles,
                        friendship -> !friendship.isAccepted() && friendship.getRequesterId().equals(playerId)),
                profilesOf(all, playerId, profiles, friendship -> friendship.isAcceptanceNewFor(playerId)));
    }

    /** #357: the player saw that their requests were accepted; "Du nouveau !" no longer says it. */
    @Transactional
    public void markAcceptancesSeen(UUID playerId) {
        friendships.findAllOf(playerId).stream()
                .filter(friendship -> friendship.isAcceptanceNewFor(playerId))
                .forEach(Friendship::markAcceptanceSeen);
    }

    private static List<PlayerProfile> profilesOf(List<Friendship> all, UUID playerId,
            Map<UUID, PlayerProfile> profiles, Predicate<Friendship> which) {
        return all.stream()
                .filter(which)
                .map(friendship -> profiles.get(friendship.other(playerId)))
                .filter(profile -> profile != null)
                .sorted(Comparator.comparing(PlayerProfile::displayName, String.CASE_INSENSITIVE_ORDER))
                .toList();
    }

    private static FriendStatus statusFor(Friendship friendship, UUID playerId) {
        if (friendship.isAccepted()) {
            return FriendStatus.FRIEND;
        }
        return friendship.getRequesterId().equals(playerId) ? FriendStatus.REQUESTED : FriendStatus.INCOMING;
    }

    private void checkCanBeFriends(UUID playerId, UUID otherId) {
        if (playerId.equals(otherId)) {
            throw new IllegalArgumentException("A player cannot be their own friend");
        }
        if (!players.findMissing(Set.of(otherId)).isEmpty()) {
            throw new IllegalArgumentException("Unknown player: " + otherId);
        }
        if (players.isGuest(otherId) || players.isGuest(playerId)) {
            throw new IllegalArgumentException("A guest has no account, so no friends: add them to a match by name");
        }
    }
}
