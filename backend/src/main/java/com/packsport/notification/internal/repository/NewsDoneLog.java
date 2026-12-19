package com.packsport.notification.internal.repository;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

/**
 * #394: the pieces of news each player marked done (table {@code news_done}). Plain SQL like
 * {@link PushDigestLog}: a set of keys per player, nothing to map.
 */
@Repository
public class NewsDoneLog {

    private final JdbcTemplate jdbc;

    NewsDoneLog(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /** Notes the piece of news as done; marking it again changes nothing. */
    public void mark(UUID playerId, String key, Instant now) {
        jdbc.update("INSERT INTO news_done (player_id, item_key, done_at) VALUES (?, ?, ?) "
                + "ON CONFLICT DO NOTHING", playerId, key, Timestamp.from(now));
    }

    /** The keys the player marked done, the latest first. */
    public List<String> keys(UUID playerId) {
        return jdbc.queryForList("SELECT item_key FROM news_done WHERE player_id = ? ORDER BY done_at DESC",
                String.class, playerId);
    }

    public boolean isDone(UUID playerId, String key) {
        Integer count = jdbc.queryForObject("SELECT COUNT(*) FROM news_done WHERE player_id = ? AND item_key = ?",
                Integer.class, playerId, key);
        return count != null && count > 0;
    }

    /** Forgets what was marked before {@code before}: the matches it named are long closed. */
    public int purge(Instant before) {
        return jdbc.update("DELETE FROM news_done WHERE done_at < ?", Timestamp.from(before));
    }

    /** US-06: the account is deleted. */
    public void forget(UUID playerId) {
        jdbc.update("DELETE FROM news_done WHERE player_id = ?", playerId);
    }
}
