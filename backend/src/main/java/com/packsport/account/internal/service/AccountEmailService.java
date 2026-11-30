package com.packsport.account.internal.service;

import com.packsport.account.internal.config.AuthProperties;
import com.packsport.account.internal.model.Account;
import com.packsport.account.internal.model.AccountToken;
import com.packsport.account.internal.model.TokenPurpose;
import com.packsport.account.internal.repository.AccountRepository;
import com.packsport.account.internal.repository.AccountTokenRepository;
import com.packsport.account.internal.repository.RefreshTokenRepository;
import com.packsport.player.PlayerDirectory;
import com.packsport.player.PlayerProfile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.time.Duration;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

/**
 * Email confirmation (US-01) and password reset (US-02). Both send a single-use link
 * whose token is stored as a hash; an account receives at most
 * {@code maxEmailsPerHour} emails of each kind per hour.
 * <p>
 * Emails leave only after the transaction commits: no email for a sign-up that was
 * rolled back, and a slow SMTP server never holds a database transaction open.
 */
@Service
@Transactional(readOnly = true)
public class AccountEmailService {

    private final AccountRepository accounts;
    private final AccountTokenRepository emailTokens;
    private final RefreshTokenRepository refreshTokens;
    private final PlayerDirectory players;
    private final PasswordEncoder passwordEncoder;
    private final TokenService tokens;
    private final LoginAttemptLimiter limiter;
    private final AccountMailer mailer;
    private final AuthProperties properties;

    public AccountEmailService(
            AccountRepository accounts,
            AccountTokenRepository emailTokens,
            RefreshTokenRepository refreshTokens,
            PlayerDirectory players,
            PasswordEncoder passwordEncoder,
            TokenService tokens,
            LoginAttemptLimiter limiter,
            AccountMailer mailer,
            AuthProperties properties) {
        this.accounts = accounts;
        this.emailTokens = emailTokens;
        this.refreshTokens = refreshTokens;
        this.players = players;
        this.passwordEncoder = passwordEncoder;
        this.tokens = tokens;
        this.limiter = limiter;
        this.mailer = mailer;
        this.properties = properties;
    }

    /** Sends the confirmation link right after sign-up. Joins the sign-up transaction. */
    @Transactional
    void sendConfirmation(Account account, PlayerProfile player) {
        String token = issue(account, TokenPurpose.CONFIRM_EMAIL, properties.emailConfirmationTtl(), Instant.now());
        long hours = properties.emailConfirmationTtl().toHours();
        afterCommit(() -> mailer.sendEmailConfirmation(account.getEmail(), player.displayName(), token, hours));
    }

    /**
     * Sends a new confirmation link, e.g. when the first one expired. Does nothing if
     * the email is already confirmed.
     *
     * @throws TooManyEmailsException if the player asked too often in the last hour
     */
    @Transactional
    public void resendConfirmation(UUID playerId) {
        Account account = accounts.findByPlayerId(playerId)
                .orElseThrow(() -> new IllegalStateException("Player " + playerId + " has no account"));
        if (account.isEmailVerified()) {
            return;
        }
        if (tooManyEmails(account, TokenPurpose.CONFIRM_EMAIL, Instant.now())) {
            throw new TooManyEmailsException();
        }
        sendConfirmation(account, profileOf(account));
    }

    /**
     * Marks the email as confirmed. Older confirmation links stop working.
     *
     * @throws InvalidEmailTokenException if the link is unknown, expired or already used
     */
    @Transactional
    public void confirmEmail(String token) {
        Instant now = Instant.now();
        AccountToken emailToken = use(token, TokenPurpose.CONFIRM_EMAIL, now);
        Account account = accountOf(emailToken);
        account.confirmEmail(now);
        invalidateOthers(account, TokenPurpose.CONFIRM_EMAIL, now);
    }

    /**
     * Sends a reset link if the email has an account. The caller answers the same way
     * either way, so nobody can find out who has an account; past the hourly limit, the
     * request is silently ignored for the same reason.
     */
    @Transactional
    public void requestPasswordReset(String rawEmail) {
        Instant now = Instant.now();
        Optional<Account> found = accounts.findByEmail(Account.normalizeEmail(rawEmail));
        if (found.isEmpty() || tooManyEmails(found.get(), TokenPurpose.RESET_PASSWORD, now)) {
            return;
        }
        Account account = found.get();
        String token = issue(account, TokenPurpose.RESET_PASSWORD, properties.passwordResetTtl(), now);
        String displayName = profileOf(account).displayName();
        long minutes = properties.passwordResetTtl().toMinutes();
        afterCommit(() -> mailer.sendPasswordReset(account.getEmail(), displayName, token, minutes));
    }

    /**
     * Sets the new password, closes every session of the account (all devices log in
     * again) and lifts the login block. Clicking the link also proves the player owns the
     * email, so it counts as a confirmation.
     *
     * @throws InvalidEmailTokenException if the link is unknown, expired or already used
     * @throws IllegalArgumentException   if the new password breaks {@link PasswordPolicy}
     */
    @Transactional
    public void resetPassword(String token, String newPassword) {
        PasswordPolicy.check(newPassword);
        Instant now = Instant.now();
        AccountToken emailToken = use(token, TokenPurpose.RESET_PASSWORD, now);
        Account account = accountOf(emailToken);
        account.changePassword(passwordEncoder.encode(newPassword));
        account.confirmEmail(now);
        invalidateOthers(account, TokenPurpose.RESET_PASSWORD, now);
        refreshTokens.findByAccountIdAndRevokedAtIsNull(account.getId()).forEach(refresh -> refresh.revoke(now));
        limiter.recordSuccess(account.getEmail());
    }

    private String issue(Account account, TokenPurpose purpose, Duration ttl, Instant now) {
        String token = tokens.newOpaqueToken();
        emailTokens.save(new AccountToken(account.getId(), purpose, TokenService.hash(token), now, now.plus(ttl)));
        return token;
    }

    private AccountToken use(String token, TokenPurpose purpose, Instant now) {
        if (token == null || token.isBlank()) {
            throw new InvalidEmailTokenException();
        }
        AccountToken emailToken = emailTokens.findByTokenHash(TokenService.hash(token))
                .filter(found -> found.isUsableFor(purpose, now))
                .orElseThrow(InvalidEmailTokenException::new);
        emailToken.markUsed(now);
        return emailToken;
    }

    /** Older links of the same kind become pointless once one of them was used. */
    private void invalidateOthers(Account account, TokenPurpose purpose, Instant now) {
        emailTokens.findByAccountIdAndPurposeAndUsedAtIsNull(account.getId(), purpose)
                .forEach(other -> other.markUsed(now));
    }

    private boolean tooManyEmails(Account account, TokenPurpose purpose, Instant now) {
        long recent = emailTokens.countByAccountIdAndPurposeAndCreatedAtAfter(
                account.getId(), purpose, now.minus(Duration.ofHours(1)));
        return recent >= properties.maxEmailsPerHour();
    }

    private Account accountOf(AccountToken emailToken) {
        return accounts.findById(emailToken.getAccountId()).orElseThrow(InvalidEmailTokenException::new);
    }

    private PlayerProfile profileOf(Account account) {
        return players.findProfile(account.getPlayerId())
                .orElseThrow(() -> new IllegalStateException("Account " + account.getId() + " has no player"));
    }

    /** Runs once the current transaction has committed; right away when there is none. */
    private static void afterCommit(Runnable action) {
        if (!TransactionSynchronizationManager.isSynchronizationActive()) {
            action.run();
            return;
        }
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                action.run();
            }
        });
    }
}
