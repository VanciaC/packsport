package com.packsport.notification.internal.service;

import com.packsport.notification.internal.repository.NewsDoneLog;
import com.packsport.notification.internal.repository.PushDigestLog;
import com.packsport.notification.internal.repository.PushSubscriptionRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.time.Instant;
import java.util.UUID;

/**
 * #382: every few minutes, the news no action announces, for each player with a device (the others
 * would receive nothing anyway). Off while the server sends no push. Like a Laravel scheduled
 * command; a player whose check fails is skipped until the next run.
 */
@Component
class PushDigestJob {

    private static final Logger log = LoggerFactory.getLogger(PushDigestJob.class);
    /** Longer than any rating window (72 hours), so a match is never pushed twice. */
    private static final Duration KEPT = Duration.ofDays(90);

    private final PushDispatcher dispatcher;
    private final PushSubscriptionRepository subscriptions;
    private final PushDigest digest;
    private final PushDigestLog digestLog;
    private final NewsDoneLog newsDone;

    PushDigestJob(PushDispatcher dispatcher, PushSubscriptionRepository subscriptions, PushDigest digest,
            PushDigestLog digestLog, NewsDoneLog newsDone) {
        this.dispatcher = dispatcher;
        this.subscriptions = subscriptions;
        this.digest = digest;
        this.digestLog = digestLog;
        this.newsDone = newsDone;
    }

    @Scheduled(fixedDelayString = "${packsport.push.digest-every:PT5M}", initialDelayString = "PT2M")
    void run() {
        Instant now = Instant.now();
        // #394: the rows marked done name matches whose rating closed long ago.
        newsDone.purge(now.minus(KEPT));
        if (!dispatcher.enabled()) {
            return;
        }
        for (UUID playerId : subscriptions.findPlayerIds()) {
            try {
                digest.check(playerId, now);
            } catch (RuntimeException e) {
                log.warn("Push digest of player {} failed: {}", playerId, e.toString());
            }
        }
        digestLog.purge(now.minus(KEPT));
    }
}
