package com.packsport.match.internal.web;

import com.packsport.account.CurrentPlayer;
import com.packsport.match.internal.model.Match;
import com.packsport.match.internal.service.MatchService;
import com.packsport.player.PlayerDirectory;
import com.packsport.player.PlayerProfile;
import com.packsport.sport.PeriodScore;
import com.packsport.sport.Side;
import com.packsport.player.Sex;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Stream;

/**
 * "Mes matchs" (US-13, #32): the logged-in player's matches with what the app shows of them,
 * the players' names and photos included, so one request fills the list and a match's page.
 * Under /api/me because the list depends on who asks.
 */
@RestController
class MyMatchesController {

    private final MatchService matches;
    private final PlayerDirectory players;

    MyMatchesController(MatchService matches, PlayerDirectory players) {
        this.matches = matches;
        this.players = players;
    }

    /** The matches the player played in or created, latest played first. */
    @GetMapping("/api/me/matches")
    List<MyMatchResponse> myMatches(@CurrentPlayer UUID playerId) {
        List<Match> found = matches.findPlayedOrCreatedBy(playerId);
        // One query for every player of every match, not one per player.
        Map<UUID, PlayerProfile> profiles = players.findProfiles(found.stream()
                .flatMap(match -> Stream.concat(match.playerIds(Side.A).stream(), match.playerIds(Side.B).stream()))
                .distinct()
                .toList());
        return found.stream().map(match -> MyMatchResponse.from(match, playerId, profiles)).toList();
    }

    /**
     * One of "my" matches.
     *
     * @param mySide    A or B, the side the player played on; null if they only created it
     * @param canManage the sides whose score and stats the player enters (US-15, US-17)
     * @param score       null until somebody enters it
     * @param createdByMe the player created it: they validate it and may delete it (US-16)
     * @param validatedAt when it was validated, by its creator or by the delay; null while not
     * @param validatesAt when it validates itself if its creator does not (72 h after creation)
     */
    record MyMatchResponse(
            UUID id,
            String sportCode,
            Instant playedAt,
            String location,
            int playersPerSide,
            SideView sideA,
            SideView sideB,
            Side mySide,
            List<Side> canManage,
            List<PeriodScore> score,
            boolean createdByMe,
            Instant validatedAt,
            Instant validatesAt,
            Instant createdAt) {

        static MyMatchResponse from(Match match, UUID playerId, Map<UUID, PlayerProfile> profiles) {
            List<Side> canManage = Stream.of(Side.A, Side.B).filter(side -> match.manages(playerId, side)).toList();
            return new MyMatchResponse(match.getId(), match.getSportCode(), match.getPlayedAt(), match.getLocation(),
                    match.getPlayersPerSide(), side(match, Side.A, profiles), side(match, Side.B, profiles),
                    match.sideOf(playerId).orElse(null), canManage,
                    match.score().map(score -> score.periods()).orElse(null),
                    match.getCreatedBy().equals(playerId), match.validatedAt(Instant.now()).orElse(null),
                    match.validatesAt(), match.getCreatedAt());
        }

        private static SideView side(Match match, Side side, Map<UUID, PlayerProfile> profiles) {
            return new SideView(match.sideName(side), players(match.playerIds(side), profiles));
        }

        private static List<PlayerView> players(Collection<UUID> ids, Map<UUID, PlayerProfile> profiles) {
            return ids.stream()
                    .map(profiles::get)
                    .filter(java.util.Objects::nonNull)
                    .map(profile -> new PlayerView(profile.id(), profile.displayName(), profile.handle(),
                            profile.photoUrl(), profile.guest(), profile.sex()))
                    .toList();
        }
    }

    /** @param name null when the side uses its default name; the apps translate it */
    record SideView(String name, List<PlayerView> players) {
    }

    /**
     * @param photoUrl relative to the API, null without a photo
     * @param sex      null when not defined (#183), for grammatical agreement
     */
    record PlayerView(UUID id, String displayName, String handle, String photoUrl, boolean guest, Sex sex) {
    }
}
