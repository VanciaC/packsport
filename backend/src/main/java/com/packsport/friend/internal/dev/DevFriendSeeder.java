package com.packsport.friend.internal.dev;

import com.packsport.friend.internal.service.FriendService;
import com.packsport.player.PlayerDirectory;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.UUID;

/**
 * Demo friends (#86), with the {@code dev} profile only, after the accounts and before the teams
 * (whose captains invite friends). Alice, the demo login, is friends with the next six players,
 * has a request to answer from the eighth and one sent to the ninth; the last three are strangers
 * to find and add. Bob and Farid are friends too, so Bob can be asked about too.
 */
@Component
@Profile("dev")
@Order(2)
class DevFriendSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DevFriendSeeder.class);

    private final FriendService friendService;
    private final PlayerDirectory playerDirectory;

    DevFriendSeeder(FriendService friendService, PlayerDirectory playerDirectory) {
        this.friendService = friendService;
        this.playerDirectory = playerDirectory;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (friendService.count() > 0) {
            log.info("Friendships already exist, demo friends not seeded");
            return;
        }
        List<UUID> players = playerDirectory.findAllIds().stream()
                .filter(id -> !playerDirectory.isGuest(id))
                .toList();
        if (players.size() < 9) {
            log.warn("Demo friends need 9 players with an account, found {}: not seeded", players.size());
            return;
        }
        UUID alice = players.get(0);
        for (int i = 1; i <= 6; i++) {
            befriend(alice, players.get(i));
        }
        befriend(players.get(1), players.get(5));
        friendService.request(players.get(7), alice);
        friendService.request(alice, players.get(8));
        log.info("Seeded demo friends: Alice has 6 friends, 1 request to answer and 1 sent");
    }

    private void befriend(UUID a, UUID b) {
        friendService.request(a, b);
        friendService.request(b, a);
        // #357: long-standing friends: "Du nouveau !" has nothing to say about them.
        friendService.markAcceptancesSeen(a);
    }
}
