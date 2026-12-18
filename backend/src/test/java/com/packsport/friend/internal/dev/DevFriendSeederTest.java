package com.packsport.friend.internal.dev;

import com.packsport.TestcontainersConfiguration;
import com.packsport.friend.internal.service.FriendService;
import com.packsport.friend.internal.service.Friends;
import com.packsport.player.PlayerDirectory;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.ActiveProfiles;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

/** The {@code dev} profile runs the seeders when the context starts, on its own database. */
@SpringBootTest
@ActiveProfiles("dev")
@Import(TestcontainersConfiguration.class)
class DevFriendSeederTest {

    @Autowired
    private DevFriendSeeder seeder;

    @Autowired
    private FriendService friends;

    @Autowired
    private PlayerDirectory players;

    @Test
    void aliceHasSixFriendsARequestToAnswerAndOneSent() {
        UUID alice = players.findAllIds().getFirst();

        Friends hers = friends.list(alice);

        assertThat(hers.friends()).hasSize(6);
        assertThat(hers.incoming()).hasSize(1);
        assertThat(hers.outgoing()).hasSize(1);
        // #357: seeded friendships are old news.
        assertThat(hers.newlyAccepted()).isEmpty();
    }

    @Test
    void doesNothingWhenFriendshipsExist() {
        long before = friends.count();

        seeder.run(new DefaultApplicationArguments());

        assertThat(friends.count()).isEqualTo(before);
    }
}
