package com.packsport.account.internal.web;

import com.packsport.account.CurrentPlayer;
import com.packsport.account.internal.service.AccountEmailService;
import com.packsport.account.internal.service.AccountService;
import com.packsport.account.internal.service.EmailAlreadyUsedException;
import com.packsport.account.internal.service.InvalidCredentialsException;
import com.packsport.account.internal.service.InvalidEmailTokenException;
import com.packsport.account.internal.service.InvalidRefreshTokenException;
import com.packsport.account.internal.service.TooManyEmailsException;
import com.packsport.account.internal.service.TooManyLoginAttemptsException;
import com.packsport.player.InvalidGuestClaimException;
import com.packsport.player.PlayerDirectory;
import com.packsport.player.UnlockedAtouts;
import com.packsport.sport.SportCatalog;
import com.packsport.sport.SportConfig;
import jakarta.validation.Valid;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.UUID;

@RestController
class AuthController {

    private final AccountService accountService;
    private final AccountEmailService emailService;
    private final PlayerDirectory players;
    private final UnlockedAtouts unlockedAtouts;
    private final SportCatalog sports;

    AuthController(AccountService accountService, AccountEmailService emailService, PlayerDirectory players,
            UnlockedAtouts unlockedAtouts, SportCatalog sports) {
        this.accountService = accountService;
        this.emailService = emailService;
        this.players = players;
        this.unlockedAtouts = unlockedAtouts;
        this.sports = sports;
    }

    /** Signs up and logs in at once (US-01). Public. */
    @PostMapping("/api/auth/register")
    @ResponseStatus(HttpStatus.CREATED)
    TokenResponse register(@Valid @RequestBody RegisterRequest request) {
        return TokenResponse.from(accountService.register(request.toCommand()));
    }

    /** Public. */
    @PostMapping("/api/auth/login")
    TokenResponse login(@Valid @RequestBody LoginRequest request) {
        return TokenResponse.from(accountService.login(request.email(), request.password()));
    }

    /** Exchanges a refresh token for a new pair. Public: the access token may have expired. */
    @PostMapping("/api/auth/refresh")
    TokenResponse refresh(@Valid @RequestBody RefreshTokenRequest request) {
        return TokenResponse.from(accountService.refresh(request.refreshToken()));
    }

    /**
     * Closes the session of this refresh token. The access token still works until it
     * expires (15 minutes): the app simply forgets it.
     */
    @PostMapping("/api/auth/logout")
    ResponseEntity<Void> logout(@Valid @RequestBody RefreshTokenRequest request) {
        accountService.logout(request.refreshToken());
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/api/me")
    ResponseEntity<MeResponse> me(@CurrentPlayer UUID playerId) {
        return ResponseEntity.of(players.findProfile(playerId).flatMap(player ->
                accountService.findByPlayerId(playerId)
                        .map(account -> MeResponse.from(player, account.getEmail(), account.isEmailVerified(),
                                unlockedAtouts(playerId), account.getSeenTips()))));
    }

    /** #56: by sport, the atouts the player's badges unlocked; a sport without any is left out. */
    private Map<String, List<String>> unlockedAtouts(UUID playerId) {
        Map<String, List<String>> bySport = new TreeMap<>();
        for (SportConfig sport : sports.findAllActive()) {
            List<String> codes = unlockedAtouts.of(playerId, sport.code()).stream().sorted().toList();
            if (!codes.isEmpty()) {
                bySport.put(sport.code(), codes);
            }
        }
        return bySport;
    }

    /** The link of the confirmation email (US-01) lands in the app, which posts its token here. Public. */
    @PostMapping("/api/auth/confirm-email")
    ResponseEntity<Void> confirmEmail(@Valid @RequestBody ConfirmEmailRequest request) {
        emailService.confirmEmail(request.token());
        return ResponseEntity.noContent().build();
    }

    /** Sends a new confirmation email to the logged-in player. */
    @PostMapping("/api/auth/confirm-email/resend")
    ResponseEntity<Void> resendConfirmation(@CurrentPlayer UUID playerId) {
        emailService.resendConfirmation(playerId);
        return ResponseEntity.accepted().build();
    }

    /**
     * Forgotten password (US-02). Always 202, whether the email has an account or not,
     * so nobody can use this route to find out who is registered. Public.
     */
    @PostMapping("/api/auth/password-reset")
    ResponseEntity<Void> requestPasswordReset(@Valid @RequestBody PasswordResetRequest request) {
        emailService.requestPasswordReset(request.email());
        return ResponseEntity.accepted().build();
    }

    /** Sets the new password with the token of the reset email, then every device logs in again. Public. */
    @PostMapping("/api/auth/password-reset/confirm")
    ResponseEntity<Void> resetPassword(@Valid @RequestBody NewPasswordRequest request) {
        emailService.resetPassword(request.token(), request.newPassword());
        return ResponseEntity.noContent().build();
    }

    @ExceptionHandler(IllegalArgumentException.class)
    ProblemDetail handleInvalid(IllegalArgumentException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, ex.getMessage());
    }

    @ExceptionHandler(EmailAlreadyUsedException.class)
    ProblemDetail handleEmailUsed(EmailAlreadyUsedException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, ex.getMessage());
    }

    /** A unique index caught two sign-ups with the same email or handle at the same moment. */
    @ExceptionHandler(DataIntegrityViolationException.class)
    ProblemDetail handleConcurrentSignUp() {
        return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, "Sign-up conflicted with another one, try again");
    }

    /** An email link that no longer works: the app offers to send a new one. */
    /** Sign-up through a guest's link that no longer works (US-52). */
    @ExceptionHandler(InvalidGuestClaimException.class)
    ProblemDetail handleInvalidGuestClaim(InvalidGuestClaimException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, ex.getMessage());
    }

    @ExceptionHandler(InvalidEmailTokenException.class)
    ProblemDetail handleInvalidEmailToken(InvalidEmailTokenException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, ex.getMessage());
    }

    @ExceptionHandler(TooManyEmailsException.class)
    ProblemDetail handleTooManyEmails(TooManyEmailsException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.TOO_MANY_REQUESTS, ex.getMessage());
    }

    @ExceptionHandler({InvalidCredentialsException.class, InvalidRefreshTokenException.class})
    ProblemDetail handleUnauthorized(RuntimeException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.UNAUTHORIZED, ex.getMessage());
    }

    @ExceptionHandler(TooManyLoginAttemptsException.class)
    ResponseEntity<ProblemDetail> handleTooMany(TooManyLoginAttemptsException ex) {
        long seconds = Math.max(1, ex.getRetryAfter().toSeconds());
        return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                .header(HttpHeaders.RETRY_AFTER, String.valueOf(seconds))
                .body(ProblemDetail.forStatusAndDetail(HttpStatus.TOO_MANY_REQUESTS, ex.getMessage()));
    }
}
