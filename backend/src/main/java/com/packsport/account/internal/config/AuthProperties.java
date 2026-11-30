package com.packsport.account.internal.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.time.Duration;

/**
 * Settings under {@code packsport.auth} in application.yml.
 *
 * @param jwtSecret          base64 key signing the access tokens, at least 32 bytes. Blank: a random key
 *                           is drawn at startup (fine locally, but tokens die with each restart)
 * @param accessTokenTtl     lifetime of an access token (JWT)
 * @param refreshTokenTtl    lifetime of a refresh token, renewed at each use
 * @param bcryptStrength     cost of password hashing; each +1 doubles the time
 * @param maxLoginFailures   failed logins allowed per email within {@code loginFailureWindow}
 * @param loginFailureWindow how long failed logins are remembered and an email stays blocked
 * @param emailConfirmationTtl how long the link of a confirmation email works (US-01)
 * @param passwordResetTtl   how long the link of a password reset email works (US-02)
 * @param maxEmailsPerHour   emails of one kind an account can receive per hour
 */
@ConfigurationProperties("packsport.auth")
public record AuthProperties(
        String jwtSecret,
        Duration accessTokenTtl,
        Duration refreshTokenTtl,
        int bcryptStrength,
        int maxLoginFailures,
        Duration loginFailureWindow,
        Duration emailConfirmationTtl,
        Duration passwordResetTtl,
        int maxEmailsPerHour) {
}
