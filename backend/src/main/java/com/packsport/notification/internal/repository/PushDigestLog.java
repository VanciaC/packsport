package com.packsport.notification.internal.repository;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.UUID;

/**
 * #382: what the periodic check already pushed to each player (table {@code push_digest}). Plain
 * SQL: one insert that only succeeds the first time is all it needs, and it stays right with two
 * servers checking at once.
 */
@Repository
public class PushDigestLog {

    private final JdbcTemplate jdbc;

    PushDigestLog(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /** Notes the news as pushed: true the first time, false if it already was. */
    public boolean claim(UUID playerId, String key, Instant now) {
        return jdbc.update("INSERT INTO push_digest (player_id, item_key, sent_at) VALUES (?, ?, ?) "
                + "ON CONFLICT DO NOTHING", playerId, key, Timestamp.from(now)) == 1;
    }

    /** Forgets what was pushed before {@code before}: a rating window lasts 72 hours. */
    public int purge(Instant before) {
        return jdbc.update("DELETE FROM push_digest WHERE sent_at < ?", Timestamp.from(before));
    }

    /** US-06: the account is deleted. */
    public void forget(UUID playerId) {
        jdbc.update("DELETE FROM push_digest WHERE player_id = ?", playerId);
    }
}
