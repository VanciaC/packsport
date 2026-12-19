package com.packsport.notification.internal.service;

import com.packsport.TestPlayers;
import com.packsport.TestcontainersConfiguration;
import com.packsport.account.internal.service.TokenService;
import com.packsport.friend.internal.service.FriendService;
import com.packsport.notification.internal.model.PushCategory;
import com.packsport.player.PlayerDirectory;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import java.time.Duration;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicReference;

import static org.assertj.core.api.Assertions.assertThat;
import static org.awaitility.Awaitility.await;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * #382 end to end, without a rollback: once the friend request is committed, the push leaves on
 * another thread than the request's.
 */
@SpringBootTest
@Import(TestcontainersConfiguration.class)
class NoticeListenerIntegrationTest {

    @MockitoBean
    private PushDispatcher dispatcher;

    @Autowired
    private FriendService friends;

    @Autowired
    private PlayerDirectory directory;

    @Autowired
    private TokenService tokens;

    @Test
    void pushesAfterTheCommitOnAnotherThread() {
        TestPlayers players = new TestPlayers(directory, tokens);
        UUID lea = UUID.fromString(players.create("Lea"));
        UUID hugo = UUID.fromString(players.create("Hugo"));
        when(dispatcher.enabled()).thenReturn(true);
        AtomicReference<Thread> sentOn = new AtomicReference<>();
        doAnswer(call -> {
            sentOn.set(Thread.currentThread());
            return 1;
        }).when(dispatcher).send(eq(hugo), any(), any());

        friends.request(lea, hugo);

        await().atMost(Duration.ofSeconds(10)).untilAsserted(() ->
                verify(dispatcher).send(eq(hugo), eq(PushCategory.FRIENDS_AND_TEAMS), any()));
        assertThat(sentOn.get()).isNotEqualTo(Thread.currentThread());
    }
}
