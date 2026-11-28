package com.packsport.account.internal.service;

import com.packsport.account.internal.config.AuthProperties;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Blocks an email after too many failed logins in a short time (#15, US-02), to slow
 * down password guessing. After {@code maxLoginFailures} failures within the window,
 * logins for that email are refused until the oldest failure leaves the window.
 * <p>
 * Kept in memory: enough for one API instance. With several instances behind a load
 * balancer, the counters would move to a shared store (Redis or the database).
 */
@Component
public class LoginAttemptLimiter {

    private final int maxFailures;
    private final Duration window;
    private final Clock clock;
    private final Map<String, Deque<Instant>> failuresByEmail = new ConcurrentHashMap<>();

    @Autowired
    public LoginAttemptLimiter(AuthProperties properties) {
        this(properties.maxLoginFailures(), properties.loginFailureWindow(), Clock.systemUTC());
    }

    LoginAttemptLimiter(int maxFailures, Duration window, Clock clock) {
        this.maxFailures = maxFailures;
        this.window = window;
        this.clock = clock;
    }

    /**
     * @throws TooManyLoginAttemptsException if the email is blocked right now
     */
    public void checkAllowed(String email) {
        Deque<Instant> failures = failuresByEmail.get(email);
        if (failures == null) {
            return;
        }
        synchronized (failures) {
            Instant now = clock.instant();
            forgetOld(failures, now);
            if (failures.size() >= maxFailures) {
                throw new TooManyLoginAttemptsException(Duration.between(now, failures.peekFirst().plus(window)));
            }
        }
    }

    public void recordFailure(String email) {
        Deque<Instant> failures = failuresByEmail.computeIfAbsent(email, key -> new ArrayDeque<>());
        synchronized (failures) {
            Instant now = clock.instant();
            forgetOld(failures, now);
            failures.addLast(now);
        }
    }

    /** A successful login clears the count. */
    public void recordSuccess(String email) {
        failuresByEmail.remove(email);
    }

    private void forgetOld(Deque<Instant> failures, Instant now) {
        while (!failures.isEmpty() && !failures.peekFirst().plus(window).isAfter(now)) {
            failures.removeFirst();
        }
    }
}
