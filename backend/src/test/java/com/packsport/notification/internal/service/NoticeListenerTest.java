package com.packsport.notification.internal.service;

import com.packsport.friend.FriendNotice;
import com.packsport.match.MatchNotice;
import com.packsport.notification.internal.model.PushCategory;
import com.packsport.player.PlayerDirectory;
import com.packsport.player.PlayerProfile;
import com.packsport.player.Sex;
import com.packsport.team.TeamNotice;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/** Who each notice is pushed to (#382); the categories are filtered by {@link PushDispatcher}. */
class NoticeListenerTest {

    private final PushDispatcher dispatcher = mock(PushDispatcher.class);
    private final PlayerDirectory players = mock(PlayerDirectory.class);
    private final NoticeListener listener = new NoticeListener(dispatcher, players);

    private final UUID lea = UUID.randomUUID();
    private final UUID hugo = UUID.randomUUID();
    private final UUID sami = UUID.randomUUID();

    @BeforeEach
    void setUp() {
        when(dispatcher.enabled()).thenReturn(true);
        Map<UUID, PlayerProfile> profiles = Map.of(lea, profile(lea, "Léa", Sex.WOMAN),
                hugo, profile(hugo, "Hugo", Sex.MAN), sami, profile(sami, "Sami", null));
        when(players.findProfiles(anyCollection())).thenAnswer(call -> {
            Map<UUID, PlayerProfile> found = new HashMap<>();
            ((Collection<?>) call.getArgument(0)).forEach(id -> {
                if (profiles.containsKey(id)) {
                    found.put((UUID) id, profiles.get(id));
                }
            });
            return found;
        });
    }

    @Test
    void pushesAMatchNoticeToEachRecipientInTheirCategory() {
        UUID match = UUID.randomUUID();

        listener.on(new MatchNotice.ScoreToConfirm(match, List.of(lea, hugo)));

        verify(dispatcher).send(eq(lea), eq(PushCategory.MATCHES), argThat(m -> m.title().equals("Un score à confirmer")));
        verify(dispatcher).send(eq(hugo), eq(PushCategory.MATCHES), any());
    }

    @Test
    void namesTheInviterInTheInvitation() {
        listener.on(new MatchNotice.Invited(UUID.randomUUID(), hugo, lea));

        verify(dispatcher).send(eq(lea), eq(PushCategory.MATCHES),
                argThat(m -> m.title().equals("Invitée à un match") && m.body().equals("Hugo t’invite à un match")));
    }

    @Test
    void pushesAChallengeToTheMembersOfTheChallengedTeam() {
        listener.on(new TeamNotice.Challenged(UUID.randomUUID(), "FC Boulot", "Les Bleus", List.of(lea, sami)));

        verify(dispatcher, times(2)).send(any(), eq(PushCategory.MATCHES), any());
        verify(dispatcher, never()).send(eq(hugo), any(), any());
    }

    @Test
    void pushesAFriendRequestToWhoWasAskedAndAnAcceptanceToWhoAsked() {
        listener.on(new FriendNotice.Requested(lea, hugo));
        listener.on(new FriendNotice.Accepted(hugo, lea));

        verify(dispatcher).send(eq(hugo), eq(PushCategory.FRIENDS_AND_TEAMS),
                argThat(m -> m.body().equals("Léa veut devenir ton amie")));
        verify(dispatcher).send(eq(lea), eq(PushCategory.FRIENDS_AND_TEAMS),
                argThat(m -> m.title().equals("Hugo a accepté ta demande")));
    }

    @Test
    void anUnknownPlayerIsSomebody() {
        listener.on(new FriendNotice.Requested(UUID.randomUUID(), hugo));

        verify(dispatcher).send(eq(hugo), any(), argThat(m -> m.body().startsWith("Quelqu’un")));
    }

    @Test
    void sendsNothingWhenTheServerHasNoKeys() {
        when(dispatcher.enabled()).thenReturn(false);

        listener.on(new FriendNotice.Requested(lea, hugo));
        listener.on(new TeamNotice.Invited(UUID.randomUUID(), "Les Bleus", lea));
        listener.on(new MatchNotice.StatsAsked(UUID.randomUUID(), lea));

        verify(dispatcher, never()).send(any(), any(), any());
        verify(players, never()).findProfiles(anyCollection());
    }

    @Test
    void oneFailedPushDoesNotStopTheOthers() {
        doThrow(new IllegalStateException("boom")).when(dispatcher).send(eq(lea), any(), any());

        listener.on(new MatchNotice.ScoreContested(UUID.randomUUID(), List.of(lea, hugo)));

        verify(dispatcher).send(eq(hugo), any(), any());
    }

    private static PlayerProfile profile(UUID id, String name, Sex sex) {
        return new PlayerProfile(id, name, null, name, "K7Q", name + "#K7Q", false, null, null, Map.of(), true, true,
                Map.of(), true, true, sex, false);
    }
}
