package com.packsport.account.internal.web;

import com.packsport.account.CurrentPlayer;
import com.packsport.account.internal.model.Tip;
import com.packsport.account.internal.service.AccountService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

/**
 * #371: the app tells which tip the player has seen, so it doesn't show again, on any device.
 * GET /api/me lists them in {@code seenTips}.
 */
@RestController
class MyTipsController {

    private final AccountService accounts;

    MyTipsController(AccountService accounts) {
        this.accounts = accounts;
    }

    /**
     * Marks {@code tip} (WELCOME, CARD, RADAR, RATE, BADGES) as seen. 204, also when it already was
     * (a PUT can be sent twice); 400 for an unknown tip, 404 if the player has no account.
     */
    @PutMapping("/api/me/tips/{tip}")
    ResponseEntity<Void> markSeen(@CurrentPlayer UUID playerId, @PathVariable Tip tip) {
        return accounts.markTipSeen(playerId, tip)
                ? ResponseEntity.noContent().build()
                : ResponseEntity.notFound().build();
    }
}
