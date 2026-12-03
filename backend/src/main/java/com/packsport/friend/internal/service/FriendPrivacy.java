package com.packsport.friend.internal.service;

import com.packsport.friend.internal.model.Friendship;
import com.packsport.friend.internal.repository.FriendshipRepository;
import com.packsport.player.PersonalDataSection;
import com.packsport.player.PlayerDeleting;
import com.packsport.player.PlayerDirectory;
import com.packsport.player.PlayerProfile;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

/**
 * US-06 for friends: the list in the export, and no friend left once the account is deleted
 * (requests sent and received included).
 */
@Component
@Transactional(readOnly = true)
class FriendPrivacy implements PersonalDataSection {

    private final FriendshipRepository friendships;
    private final PlayerDirectory players;

    FriendPrivacy(FriendshipRepository friendships, PlayerDirectory players) {
        this.friendships = friendships;
        this.players = players;
    }

    @EventListener
    @Transactional
    public void onPlayerDeleting(PlayerDeleting event) {
        friendships.deleteAll(friendships.findAllOf(event.playerId()));
    }

    @Override
    public String name() {
        return "friends";
    }

    @Override
    public int order() {
        return 60;
    }

    @Override
    public Object export(UUID playerId) {
        List<Friendship> all = friendships.findAllOf(playerId);
        Map<UUID, PlayerProfile> profiles = players.findProfiles(all.stream()
                .map(friendship -> other(friendship, playerId))
                .toList());
        return all.stream()
                .map(friendship -> new FriendData(
                        Optional.ofNullable(profiles.get(other(friendship, playerId)))
                                .map(PlayerProfile::handle).orElse(null),
                        friendship.getAcceptedAt() != null ? "FRIEND"
                                : friendship.getRequesterId().equals(playerId) ? "REQUEST_SENT" : "REQUEST_RECEIVED",
                        friendship.getCreatedAt(), friendship.getAcceptedAt()))
                .toList();
    }

    private static UUID other(Friendship friendship, UUID playerId) {
        return friendship.getRequesterId().equals(playerId) ? friendship.getAddresseeId() : friendship.getRequesterId();
    }

    /** @param status FRIEND, REQUEST_SENT or REQUEST_RECEIVED */
    record FriendData(String player, String status, Instant requestedAt, Instant acceptedAt) {
    }
}
