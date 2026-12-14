package com.packsport.match.internal.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;

/**
 * #270: every ten minutes, like a Laravel scheduled command, the opponent requests left
 * unanswered past {@link com.packsport.match.internal.model.Match#OPPONENT_ANSWER_DELAY} expire:
 * their side B becomes a side composed by hand. Scoring or validating the match settles it too,
 * so nobody waits for the next run.
 */
@Configuration
@EnableScheduling
class OpponentExpiryJob {

    private static final Logger log = LoggerFactory.getLogger(OpponentExpiryJob.class);

    private final OpponentTeamService opponents;

    OpponentExpiryJob(OpponentTeamService opponents) {
        this.opponents = opponents;
    }

    @Scheduled(fixedDelayString = "PT10M", initialDelayString = "PT1M")
    void run() {
        int expired = opponents.settleExpired();
        if (expired > 0) {
            log.info("{} opponent team requests expired", expired);
        }
    }
}
