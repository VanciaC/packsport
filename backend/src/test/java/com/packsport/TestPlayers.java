package com.packsport;

import com.packsport.account.internal.service.TokenService;
import com.packsport.player.PlayerDirectory;

import java.time.Instant;
import java.util.List;
import java.util.UUID;
import java.util.stream.IntStream;

/**
 * Test helper: creates players with an account-style tag and signs access tokens for
 * them, without going through sign-up (no password hashing, so tests stay fast).
 * The auth flow itself is tested end to end in {@code AuthApiIntegrationTest}.
 */
public final class TestPlayers {

    private final PlayerDirectory directory;
    private final TokenService tokens;

    public TestPlayers(PlayerDirectory directory, TokenService tokens) {
        this.directory = directory;
        this.tokens = tokens;
    }

    public String create(String nickname) {
        return directory.registerWithAccount(nickname, null).id().toString();
    }

    public List<String> create(int count) {
        return IntStream.rangeClosed(1, count).mapToObj(i -> create("Player " + i)).toList();
    }

    /** {@code Authorization} header value for this player. The account id is only a claim here. */
    public String bearer(String playerId) {
        return "Bearer " + tokens.accessToken(UUID.fromString(playerId), UUID.randomUUID(), Instant.now());
    }
}
