package com.packsport.account.internal.service;

import com.packsport.account.internal.config.AuthProperties;
import com.packsport.account.internal.model.Account;
import com.packsport.account.internal.model.RefreshToken;
import com.packsport.account.internal.repository.RefreshTokenRepository;
import com.packsport.player.PlayerProfile;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.UUID;

/**
 * Issues the two tokens of a session (#15):
 * <ul>
 *   <li>an <b>access token</b>, a signed JWT valid a few minutes, checked on each request
 *       without a database lookup;</li>
 *   <li>a <b>refresh token</b>, random and opaque, stored as a hash, exchanged once for a new pair.</li>
 * </ul>
 */
@Service
public class TokenService {

    static final String ISSUER = "packsport";
    private static final int REFRESH_TOKEN_BYTES = 32;

    private final JwtEncoder jwtEncoder;
    private final RefreshTokenRepository refreshTokens;
    private final AuthProperties properties;
    private final SecureRandom random = new SecureRandom();

    public TokenService(JwtEncoder jwtEncoder, RefreshTokenRepository refreshTokens, AuthProperties properties) {
        this.jwtEncoder = jwtEncoder;
        this.refreshTokens = refreshTokens;
        this.properties = properties;
    }

    /** Opens a new session, at sign-up or login. Must run inside a transaction. */
    AuthTokens openSession(Account account, PlayerProfile player, Instant now) {
        return issue(account, player, UUID.randomUUID(), now);
    }

    /** Issues the next pair of a session, after its previous refresh token was used. */
    AuthTokens continueSession(Account account, PlayerProfile player, UUID sessionId, Instant now) {
        return issue(account, player, sessionId, now);
    }

    /** The subject is the player id: that is what the other modules work with. */
    public String accessToken(UUID playerId, UUID accountId, Instant now) {
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer(ISSUER)
                .subject(playerId.toString())
                .claim("account_id", accountId.toString())
                .issuedAt(now)
                .expiresAt(now.plus(properties.accessTokenTtl()))
                .build();
        JwsHeader header = JwsHeader.with(MacAlgorithm.HS256).build();
        return jwtEncoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue();
    }

    /** Tokens are looked up by hash, so a leaked database does not leak usable tokens. */
    static String hash(String refreshToken) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(refreshToken.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 is always available", e);
        }
    }

    /** 32 random bytes, URL-safe: for refresh tokens and email links. */
    String newOpaqueToken() {
        byte[] bytes = new byte[REFRESH_TOKEN_BYTES];
        random.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private AuthTokens issue(Account account, PlayerProfile player, UUID sessionId, Instant now) {
        String refreshToken = newOpaqueToken();
        refreshTokens.save(new RefreshToken(account.getId(), sessionId, hash(refreshToken),
                now, now.plus(properties.refreshTokenTtl())));
        return new AuthTokens(accessToken(player.id(), account.getId(), now), properties.accessTokenTtl(),
                refreshToken, player);
    }
}
