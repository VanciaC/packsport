package com.packsport;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.orm.jpa.EntityManagerHolder;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.Arrays;
import java.util.Collection;
import java.util.UUID;
import java.util.regex.MatchResult;
import java.util.regex.Pattern;

/**
 * Test helper: makes players friends at once, without the request and its answer. A match
 * recorded through the API registers the creator's friends directly; any other player gets an
 * invitation (#269). Tests about something else befriend the players first.
 */
public final class TestFriends {

    private final JdbcTemplate jdbc;

    public TestFriends(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /** The player becomes friends with every player whose id is in a request body. */
    public void befriendAllIn(Object playerId, String body) {
        befriend(playerId, Pattern.compile("[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}")
                .matcher(body).results().map(MatchResult::group).toList());
    }

    /** The player becomes friends with each of the others; pairs already linked stay as they are. */
    public void befriend(Object playerId, Collection<?>... groups) {
        // In a test transaction, players just created may still sit in JPA's memory: write them
        // first, or the insert below would not see them.
        TransactionSynchronizationManager.getResourceMap().values().stream()
                .filter(EntityManagerHolder.class::isInstance)
                .map(EntityManagerHolder.class::cast)
                .forEach(holder -> holder.getEntityManager().flush());
        Timestamp now = Timestamp.from(Instant.now());
        for (Object other : Arrays.stream(groups).flatMap(Collection::stream).toList()) {
            if (other.toString().equals(playerId.toString())) {
                continue;
            }
            // Ids of no player (a test about unknown players) are left out.
            jdbc.update("""
                    insert into friendship (id, requester_id, addressee_id, created_at, accepted_at)
                    select ?, a.id, b.id, ?, ? from player a, player b where a.id = ? and b.id = ?
                    on conflict do nothing
                    """, UUID.randomUUID(), now, now, UUID.fromString(playerId.toString()),
                    UUID.fromString(other.toString()));
        }
    }
}
