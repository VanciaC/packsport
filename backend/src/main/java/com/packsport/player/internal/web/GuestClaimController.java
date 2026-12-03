package com.packsport.player.internal.web;

import com.packsport.player.GuestClaimPreview;
import com.packsport.player.PlayerDirectory;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

/**
 * The page of a guest's link (US-52), open without an account: whose profile it takes back and
 * who sent it. Signing up through it is POST /api/auth/register with {@code claimToken}; merging
 * into an existing account is POST /api/me/guest-claims/{token}.
 */
@RestController
class GuestClaimController {

    private final PlayerDirectory players;

    GuestClaimController(PlayerDirectory players) {
        this.players = players;
    }

    /** 404 if the link is unknown, expired, used, or replaced by a new one. */
    @GetMapping("/api/public/guest-claims/{token}")
    ResponseEntity<GuestClaimPreview> preview(@PathVariable String token) {
        return ResponseEntity.of(players.previewGuestClaim(token));
    }
}
