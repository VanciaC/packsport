package com.packsport.account.internal.service;

import com.packsport.account.internal.model.Account;
import com.packsport.account.internal.model.RefreshToken;
import com.packsport.account.internal.model.Tip;
import com.packsport.account.internal.repository.AccountRepository;
import com.packsport.account.internal.repository.RefreshTokenRepository;
import com.packsport.player.PlayerDirectory;
import com.packsport.player.PlayerProfile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

/** Sign-up, login, token refresh and logout (#15, US-01, US-02). */
@Service
@Transactional(readOnly = true)
public class AccountService {

    private final AccountRepository accounts;
    private final RefreshTokenRepository refreshTokens;
    private final PlayerDirectory players;
    private final PasswordEncoder passwordEncoder;
    private final TokenService tokens;
    private final LoginAttemptLimiter limiter;
    private final AccountEmailService emails;
    // Compared against when the email is unknown, so a failed login takes as long
    // whether the account exists or not (no hint from the response time).
    private final String dummyHash;

    public AccountService(
            AccountRepository accounts,
            RefreshTokenRepository refreshTokens,
            PlayerDirectory players,
            PasswordEncoder passwordEncoder,
            TokenService tokens,
            LoginAttemptLimiter limiter,
            AccountEmailService emails) {
        this.accounts = accounts;
        this.refreshTokens = refreshTokens;
        this.players = players;
        this.passwordEncoder = passwordEncoder;
        this.tokens = tokens;
        this.limiter = limiter;
        this.emails = emails;
        this.dummyHash = passwordEncoder.encode("not-a-real-password");
    }

    /**
     * Creates the player and their account, and logs them in (US-01). The player gets
     * a random tag, so two players can share a nickname. A confirmation email leaves once
     * the account is saved; the player can use the app before confirming. With a guest's link
     * (US-52), the guest's row becomes the player instead of a new one: their matches and ratings
     * follow.
     *
     * @throws com.packsport.player.InvalidGuestClaimException if the guest's link no longer works
     * @throws EmailAlreadyUsedException if the email has an account
     * @throws IllegalArgumentException  if the password breaks {@link PasswordPolicy}, or both names are missing
     */
    @Transactional
    public AuthTokens register(RegisterAccount command) {
        String email = Account.normalizeEmail(command.email());
        PasswordPolicy.check(command.password());
        if (accounts.existsByEmail(email)) {
            throw new EmailAlreadyUsedException();
        }
        // Same transaction: if the account can't be saved, the player is rolled back too.
        PlayerProfile player = command.claimToken() == null || command.claimToken().isBlank()
                ? players.registerWithAccount(command.nickname(), command.fullName(), command.sex())
                : players.claimGuestWithAccount(command.claimToken(), command.nickname(), command.fullName(),
                        command.sex());
        Account account = accounts.save(new Account(player.id(), email, passwordEncoder.encode(command.password())));
        emails.sendConfirmation(account, player);
        return tokens.openSession(account, player, Instant.now());
    }

    /**
     * @throws TooManyLoginAttemptsException if this email failed too often recently
     * @throws InvalidCredentialsException   if the email or the password is wrong
     */
    @Transactional
    public AuthTokens login(String rawEmail, String password) {
        String email = Account.normalizeEmail(rawEmail);
        limiter.checkAllowed(email);
        Optional<Account> account = accounts.findByEmail(email);
        String hash = account.map(Account::getPasswordHash).orElse(dummyHash);
        if (!passwordEncoder.matches(password == null ? "" : password, hash) || account.isEmpty()) {
            limiter.recordFailure(email);
            throw new InvalidCredentialsException();
        }
        limiter.recordSuccess(email);
        return tokens.openSession(account.get(), profileOf(account.get()), Instant.now());
    }

    /**
     * Exchanges a refresh token for a new pair (rotation). A token already used means
     * someone else holds a copy: the whole session is closed.
     * <p>
     * Not read-only and never rolled back on {@link InvalidRefreshTokenException}: the
     * session must stay closed when a reused token is detected.
     *
     * @throws InvalidRefreshTokenException if the token is unknown, expired, used or revoked
     */
    @Transactional(noRollbackFor = InvalidRefreshTokenException.class)
    public AuthTokens refresh(String refreshToken) {
        Instant now = Instant.now();
        RefreshToken token = findToken(refreshToken).orElseThrow(InvalidRefreshTokenException::new);
        if (token.isRevoked()) {
            closeSession(token.getSessionId(), now);
            throw new InvalidRefreshTokenException();
        }
        if (!token.isUsable(now)) {
            throw new InvalidRefreshTokenException();
        }
        token.revoke(now);
        Account account = accounts.findById(token.getAccountId()).orElseThrow(InvalidRefreshTokenException::new);
        return tokens.continueSession(account, profileOf(account), token.getSessionId(), now);
    }

    /** Closes the session of this refresh token. Unknown tokens are ignored: logging out twice is fine. */
    @Transactional
    public void logout(String refreshToken) {
        findToken(refreshToken).ifPresent(token -> closeSession(token.getSessionId(), Instant.now()));
    }

    /**
     * US-06: the player deletes their account, after typing their password again. Everything goes
     * at once: the account with its sessions and email links (cascades), then the player, whom
     * every module wipes ({@link com.packsport.player.PlayerDeleting}). One transaction: if any
     * part fails, nothing is deleted. Failed passwords count like failed logins, so this route is
     * no way around the login limit.
     *
     * @return false if the player has no account
     * @throws TooManyLoginAttemptsException if the password failed too often recently
     * @throws WrongPasswordException        if the password is not the account's
     */
    @Transactional(noRollbackFor = WrongPasswordException.class)
    public boolean delete(UUID playerId, String password) {
        Optional<Account> found = accounts.findByPlayerId(playerId);
        if (found.isEmpty()) {
            return false;
        }
        Account account = found.get();
        limiter.checkAllowed(account.getEmail());
        if (!passwordEncoder.matches(password == null ? "" : password, account.getPasswordHash())) {
            limiter.recordFailure(account.getEmail());
            throw new WrongPasswordException();
        }
        limiter.recordSuccess(account.getEmail());
        accounts.delete(account);
        // Written now: the sessions and email links go with it (ON DELETE CASCADE).
        accounts.flush();
        players.delete(playerId);
        return true;
    }

    /** #371: false if the player has no account (a guest). */
    @Transactional
    public boolean markTipSeen(UUID playerId, Tip tip) {
        return accounts.findByPlayerId(playerId).map(account -> {
            account.markTipSeen(tip);
            return true;
        }).orElse(false);
    }

    public Optional<Account> findByPlayerId(UUID playerId) {
        return accounts.findByPlayerId(playerId);
    }

    public long count() {
        return accounts.count();
    }

    private Optional<RefreshToken> findToken(String refreshToken) {
        if (refreshToken == null || refreshToken.isBlank()) {
            return Optional.empty();
        }
        return refreshTokens.findByTokenHash(TokenService.hash(refreshToken));
    }

    private void closeSession(UUID sessionId, Instant now) {
        refreshTokens.findBySessionId(sessionId).forEach(token -> token.revoke(now));
    }

    private PlayerProfile profileOf(Account account) {
        return players.findProfile(account.getPlayerId())
                .orElseThrow(() -> new IllegalStateException("Account " + account.getId() + " has no player"));
    }
}
