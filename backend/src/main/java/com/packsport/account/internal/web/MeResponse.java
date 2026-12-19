package com.packsport.account.internal.web;

import com.packsport.account.internal.model.Tip;
import com.packsport.player.PlayerProfile;
import com.packsport.player.Sex;
import com.packsport.player.StrongFoot;

import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

/**
 * The logged-in player, as returned by GET /api/me. The apps remind them to confirm their email
 * while {@code emailVerified} is false; {@code photoUrl} and {@code strongFoot} are null until
 * set; {@code positions} maps a sport code to the favourite position in it (US-03);
 * {@code showPosition} and {@code showStrongFoot} say whether the card shows them; {@code atouts}
 * maps a sport code to the atout of its card, {@code showAtout} whether the card shows it (US-56);
 * {@code sex} is null while not defined (#183); {@code unlockedAtouts} maps a sport code to the
 * atouts the player's badges unlocked, beyond the starter ones open to everyone (#56);
 * {@code seenTips} the tips already seen, which the app shows no more (#371).
 */
record MeResponse(
        UUID playerId,
        String email,
        boolean emailVerified,
        String nickname,
        String fullName,
        String displayName,
        String tag,
        String handle,
        String photoUrl,
        StrongFoot strongFoot,
        Map<String, String> positions,
        boolean showPosition,
        boolean showStrongFoot,
        Map<String, String> atouts,
        boolean showAtout,
        boolean showManOfTheMatch,
        Sex sex,
        Map<String, List<String>> unlockedAtouts,
        Set<Tip> seenTips) {

    static MeResponse from(PlayerProfile player, String email, boolean emailVerified,
            Map<String, List<String>> unlockedAtouts, Set<Tip> seenTips) {
        return new MeResponse(player.id(), email, emailVerified, player.nickname(), player.fullName(), player.displayName(),
                player.tag(), player.handle(), player.photoUrl(), player.strongFoot(), player.positions(),
                player.showPosition(), player.showStrongFoot(), player.atouts(), player.showAtout(),
                player.showManOfTheMatch(), player.sex(), unlockedAtouts, seenTips);
    }
}
