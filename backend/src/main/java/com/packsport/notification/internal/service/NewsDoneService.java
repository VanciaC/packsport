package com.packsport.notification.internal.service;

import com.packsport.notification.internal.repository.NewsDoneLog;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;
import java.util.UUID;
import java.util.regex.Pattern;

/**
 * #394: "Marquer comme fait" on a row of a news panel. Only what can wait has a key here: a match
 * to rate, stats to enter, a score to confirm, declarations to answer, my stats asked. Answers
 * (invitations, challenges, contests) keep their own buttons, and what is only news (a new card,
 * badges, a correction) is marked seen where it already was.
 */
@Service
public class NewsDoneService {

    /**
     * The keys the apps send: a kind, the match, and for some the side or the time of the latest
     * event, so a new declaration or a new request shows the row again.
     */
    static final Pattern KEY = Pattern.compile(
            "(rate|score):[0-9a-f-]{36}|stats:[0-9a-f-]{36}:[AB]|(declarations|stats-asked):[0-9a-f-]{36}:\\d{1,15}");

    private final NewsDoneLog log;

    NewsDoneService(NewsDoneLog log) {
        this.log = log;
    }

    /** Throws {@link IllegalArgumentException} for a key no row has. */
    public void markDone(UUID playerId, String key) {
        if (key == null || !KEY.matcher(key).matches()) {
            throw new IllegalArgumentException("Unknown news key");
        }
        log.mark(playerId, key, Instant.now());
    }

    public List<String> doneKeys(UUID playerId) {
        return log.keys(playerId);
    }

    /** #394: the rating reminder is not pushed for a match the player marked done. */
    public boolean isDone(UUID playerId, String key) {
        return log.isDone(playerId, key);
    }
}
