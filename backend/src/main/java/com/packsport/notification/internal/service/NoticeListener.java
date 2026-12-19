package com.packsport.notification.internal.service;

import com.packsport.friend.FriendNotice;
import com.packsport.match.MatchNotice;
import com.packsport.notification.internal.service.NoticeMessages.Person;
import com.packsport.notification.internal.service.NoticeMessages.Push;
import com.packsport.player.PlayerDirectory;
import com.packsport.player.PlayerProfile;
import com.packsport.team.TeamNotice;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;

import java.util.Collection;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

/**
 * Pushes what the other modules publish (#382), like a Laravel queued listener: after the action
 * is committed ({@code @TransactionalEventListener}, so a refused action pushes nothing), on
 * another thread ({@code @Async}, so a slow push service never delays the player who acted).
 * Each recipient's own choices apply in {@link PushDispatcher}. A failure is logged, never thrown:
 * the action is done anyway, and the notification stays in "Du nouveau !".
 */
@Component
class NoticeListener {

    private static final Logger log = LoggerFactory.getLogger(NoticeListener.class);
    private static final Person NOBODY = new Person("Quelqu’un", null);

    private final PushDispatcher dispatcher;
    private final PlayerDirectory players;

    NoticeListener(PushDispatcher dispatcher, PlayerDirectory players) {
        this.dispatcher = dispatcher;
        this.players = players;
    }

    @Async
    @TransactionalEventListener
    void on(MatchNotice notice) {
        if (!dispatcher.enabled()) {
            return;
        }
        Set<UUID> named = new HashSet<>(notice.recipientIds());
        switch (notice) {
            case MatchNotice.Invited invited -> named.add(invited.inviterId());
            case MatchNotice.Added added -> named.add(added.addedBy());
            case MatchNotice.StatsDeclared declared -> named.add(declared.playerId());
            default -> {
            }
        }
        Map<UUID, Person> people = people(named);
        notice.recipientIds().forEach(recipient -> send(recipient,
                NoticeMessages.of(notice, person(people, recipient), id -> person(people, id))));
    }

    @Async
    @TransactionalEventListener
    void on(TeamNotice notice) {
        if (!dispatcher.enabled()) {
            return;
        }
        List<UUID> recipients = switch (notice) {
            case TeamNotice.Invited invited -> List.of(invited.playerId());
            case TeamNotice.Challenged challenged -> challenged.recipientIds();
        };
        Map<UUID, Person> people = people(recipients);
        recipients.forEach(recipient -> send(recipient, NoticeMessages.of(notice, person(people, recipient))));
    }

    @Async
    @TransactionalEventListener
    void on(FriendNotice notice) {
        if (!dispatcher.enabled()) {
            return;
        }
        UUID recipient = switch (notice) {
            case FriendNotice.Requested requested -> requested.addresseeId();
            case FriendNotice.Accepted accepted -> accepted.requesterId();
        };
        UUID other = switch (notice) {
            case FriendNotice.Requested requested -> requested.requesterId();
            case FriendNotice.Accepted accepted -> accepted.accepterId();
        };
        Map<UUID, Person> people = people(List.of(recipient, other));
        send(recipient, NoticeMessages.of(notice, person(people, recipient), person(people, other)));
    }

    private void send(UUID recipient, Push push) {
        try {
            dispatcher.send(recipient, push.category(), push.message());
        } catch (RuntimeException e) {
            log.warn("Push to player {} failed: {}", recipient, e.toString());
        }
    }

    private Map<UUID, Person> people(Collection<UUID> ids) {
        Map<UUID, Person> people = new HashMap<>();
        players.findProfiles(ids).forEach((id, profile) -> people.put(id, toPerson(profile)));
        return people;
    }

    private static Person toPerson(PlayerProfile profile) {
        return new Person(profile.displayName(), profile.sex());
    }

    private static Person person(Map<UUID, Person> people, UUID id) {
        return people.getOrDefault(id, NOBODY);
    }
}
