package com.packsport.account.internal.service;

import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class LoginAttemptLimiterTest {

    private static final String EMAIL = "zizou@example.com";

    private final MutableClock clock = new MutableClock(Instant.parse("2026-11-28T20:00:00Z"));
    private final LoginAttemptLimiter limiter = new LoginAttemptLimiter(5, Duration.ofMinutes(15), clock);

    @Test
    void allowsAnEmailThatNeverFailed() {
        assertThatCode(() -> limiter.checkAllowed(EMAIL)).doesNotThrowAnyException();
    }

    @Test
    void allowsFourFailures() {
        fail(4);

        assertThatCode(() -> limiter.checkAllowed(EMAIL)).doesNotThrowAnyException();
    }

    @Test
    void blocksAfterFiveFailures() {
        fail(5);

        assertThatThrownBy(() -> limiter.checkAllowed(EMAIL))
                .isInstanceOf(TooManyLoginAttemptsException.class)
                .extracting(ex -> ((TooManyLoginAttemptsException) ex).getRetryAfter())
                .isEqualTo(Duration.ofMinutes(15));
    }

    @Test
    void blockEndsWhenTheOldestFailureLeavesTheWindow() {
        fail(5);

        clock.advance(Duration.ofMinutes(15));

        assertThatCode(() -> limiter.checkAllowed(EMAIL)).doesNotThrowAnyException();
    }

    @Test
    void retryAfterCountsDownFromTheOldestFailure() {
        fail(1);
        clock.advance(Duration.ofMinutes(10));
        fail(4);

        assertThatThrownBy(() -> limiter.checkAllowed(EMAIL))
                .extracting(ex -> ((TooManyLoginAttemptsException) ex).getRetryAfter())
                .isEqualTo(Duration.ofMinutes(5));
    }

    @Test
    void failuresSpreadOverTimeNeverBlock() {
        for (int i = 0; i < 10; i++) {
            limiter.recordFailure(EMAIL);
            clock.advance(Duration.ofMinutes(4));
        }

        assertThatCode(() -> limiter.checkAllowed(EMAIL)).doesNotThrowAnyException();
    }

    @Test
    void successClearsTheCount() {
        fail(4);
        limiter.recordSuccess(EMAIL);
        fail(4);

        assertThatCode(() -> limiter.checkAllowed(EMAIL)).doesNotThrowAnyException();
    }

    @Test
    void emailsAreCountedSeparately() {
        fail(5);

        assertThatCode(() -> limiter.checkAllowed("ronnie@example.com")).doesNotThrowAnyException();
        assertThat(clock.instant()).isNotNull();
    }

    private void fail(int times) {
        for (int i = 0; i < times; i++) {
            limiter.recordFailure(EMAIL);
        }
    }

    /** A clock the test moves forward by hand, instead of waiting 15 minutes. */
    private static final class MutableClock extends Clock {

        private Instant now;

        MutableClock(Instant now) {
            this.now = now;
        }

        void advance(Duration duration) {
            now = now.plus(duration);
        }

        @Override
        public Instant instant() {
            return now;
        }

        @Override
        public ZoneId getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(ZoneId zone) {
            return this;
        }
    }
}
