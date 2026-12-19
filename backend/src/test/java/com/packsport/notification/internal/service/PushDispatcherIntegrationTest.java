package com.packsport.notification.internal.service;

import com.packsport.TestPlayers;
import com.packsport.TestcontainersConfiguration;
import com.packsport.account.internal.service.TokenService;
import com.packsport.notification.internal.model.PushCategory;
import com.packsport.notification.internal.model.PushSubscription;
import com.packsport.notification.internal.repository.PushSubscriptionRepository;
import com.packsport.player.PlayerDirectory;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Who receives a push and what becomes of each device (#380); the push services are replaced by a
 * fake sender. Each test is rolled back.
 */
@SpringBootTest
@Import(TestcontainersConfiguration.class)
@Transactional
class PushDispatcherIntegrationTest {

    private static final String P256DH =
            "BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4";
    private static final String AUTH = "BTBZMqHH6r4Tts7J_aSIgg";
    private static final PushMessage INVITATION =
            new PushMessage("Nouvelle invitation", "Karim t'invite au match de jeudi", "/matches");

    @MockitoBean
    private WebPushSender sender;

    @Autowired
    private PushDispatcher dispatcher;

    @Autowired
    private PushSubscriptionService pushes;

    @Autowired
    private PushSubscriptionRepository subscriptions;

    @Autowired
    private PlayerDirectory directory;

    @Autowired
    private TokenService tokens;

    private UUID zizou;

    @BeforeEach
    void setUp() {
        when(sender.enabled()).thenReturn(true);
        zizou = UUID.fromString(new TestPlayers(directory, tokens).create("Zizou"));
    }

    @Test
    void sendsTheMessageToEveryDeviceOfThePlayer() {
        PushSubscription phone = device("phone");
        PushSubscription laptop = device("laptop");
        when(sender.send(any(), any())).thenReturn(WebPushSender.Outcome.DELIVERED);

        assertThat(dispatcher.send(zizou, PushCategory.MATCHES, INVITATION)).isEqualTo(2);

        ArgumentCaptor<byte[]> payload = ArgumentCaptor.forClass(byte[].class);
        verify(sender).send(argThat(d -> d.getId().equals(phone.getId())), payload.capture());
        verify(sender).send(argThat(d -> d.getId().equals(laptop.getId())), any());
        assertThat(new String(payload.getValue(), StandardCharsets.UTF_8)).isEqualTo(
                "{\"title\":\"Nouvelle invitation\",\"body\":\"Karim t'invite au match de jeudi\",\"url\":\"/matches\"}");
    }

    @Test
    void sendsNothingInACategoryThePlayerTurnedOff() {
        device("phone");
        pushes.updatePreferences(zizou, Map.of(PushCategory.MATCHES, false));

        assertThat(dispatcher.send(zizou, PushCategory.MATCHES, INVITATION)).isZero();
        verify(sender, never()).send(any(), any());
    }

    @Test
    void forgetsADeviceThePushServiceNoLongerKnowsAndKeepsOneThatFailed() {
        PushSubscription gone = device("gone");
        PushSubscription busy = device("busy");
        when(sender.send(argThat(d -> d != null && d.getId().equals(gone.getId())), any()))
                .thenReturn(WebPushSender.Outcome.GONE);
        when(sender.send(argThat(d -> d != null && d.getId().equals(busy.getId())), any()))
                .thenReturn(WebPushSender.Outcome.FAILED);

        assertThat(dispatcher.send(zizou, PushCategory.RATINGS, INVITATION)).isZero();

        assertThat(subscriptions.findById(gone.getId())).isEmpty();
        assertThat(subscriptions.findById(busy.getId())).isPresent();
    }

    @Test
    void theTestPushIgnoresTheCategories() {
        device("phone");
        for (PushCategory category : PushCategory.values()) {
            pushes.updatePreferences(zizou, Map.of(category, false));
        }
        when(sender.send(any(), any())).thenReturn(WebPushSender.Outcome.DELIVERED);

        assertThat(dispatcher.sendTest(zizou)).isEqualTo(1);
    }

    @Test
    void sendsNothingWhenTheServerHasNoKeys() {
        device("phone");
        when(sender.enabled()).thenReturn(false);

        assertThat(dispatcher.send(zizou, PushCategory.MATCHES, INVITATION)).isZero();
        verify(sender, never()).send(any(), any());
    }

    private PushSubscription device(String name) {
        return subscriptions.saveAndFlush(new PushSubscription(zizou,
                "https://fcm.googleapis.com/fcm/send/" + name + "-" + UUID.randomUUID(), P256DH, AUTH, name,
                Instant.now()));
    }
}
