package com.packsport;

import org.springframework.jdbc.core.JdbcTemplate;

import java.time.Instant;
import java.sql.Timestamp;
import java.util.UUID;

/**
 * Test helper: saves a center straight into its table (#89), so the tests of other modules need
 * nothing internal to the center module.
 */
public final class TestCenters {

    private TestCenters() {
    }

    public static UUID create(JdbcTemplate jdbc, String name, String city) {
        UUID id = UUID.randomUUID();
        jdbc.update("""
                INSERT INTO center (id, source, external_id, name, city, postal_code, pitch_count, search_text,
                                    active, imported_at)
                VALUES (?, 'TEST', ?, ?, ?, '00000', 4, ?, true, ?)""",
                id, id.toString(), name, city, (name + " " + city).toLowerCase(), Timestamp.from(Instant.now()));
        return id;
    }
}
