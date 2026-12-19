package com.packsport.match.internal.web;

import com.packsport.match.TeamLook;
import com.packsport.match.TeamLooks;
import com.packsport.match.TeamRosters;
import com.packsport.account.CurrentPlayer;
import com.packsport.match.internal.model.Match;
import com.packsport.match.internal.model.MatchInvitation;
import com.packsport.match.internal.model.StatRequest;
import com.packsport.match.internal.service.MatchInvitationService;
import com.packsport.match.internal.service.MatchService;
import com.packsport.match.internal.service.ScoreContestService;
import com.packsport.player.PlayerDirectory;
import com.packsport.player.PlayerProfile;
import com.packsport.player.Sex;
import com.packsport.sport.PeriodScore;
import com.packsport.sport.Side;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.Collection;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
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
    private final MatchInvitationService invitations;
    private final PlayerDirectory players;
    private final TeamLooks teamLooks;
    private final TeamRosters rosters;
    private final ScoreContestService contests;

    MyMatchesController(MatchService matches, MatchInvitationService invitations, PlayerDirectory players,
            TeamLooks teamLooks, TeamRosters rosters, ScoreContestService contests) {
        this.contests = contests;
        this.rosters = rosters;
        this.teamLooks = teamLooks;
        this.matches = matches;
        this.invitations = invitations;
        this.players = players;
    }

    /**
     * The matches the player played in or created, latest played first, with those whose score they
     * can contest for their team without having played (#297).
     */
    @GetMapping("/api/me/matches")
    List<MyMatchResponse> myMatches(@CurrentPlayer UUID playerId) {
        List<Match> found = Stream.concat(matches.findPlayedOrCreatedBy(playerId).stream(),
                        contests.followedBy(playerId).stream())
                .distinct()
                .sorted(Comparator.comparing(Match::getPlayedAt).thenComparing(Match::getCreatedAt).reversed())
                .toList();
        Map<UUID, List<MatchInvitation>> pending = invitations.pendingOf(found);
        // One query for every player of every match, invited ones included, not one per player.
        Map<UUID, PlayerProfile> profiles = players.findProfiles(Stream.concat(
                        found.stream().flatMap(match ->
                                Stream.concat(match.playerIds(Side.A).stream(), match.playerIds(Side.B).stream())),
                        pending.values().stream().flatMap(List::stream).map(MatchInvitation::getPlayerId))
                .distinct()
                .toList());
        // One query for the crests of every team, too.
        Map<UUID, TeamLook> looks = teamLooks.of(found.stream()
                .flatMap(match -> Stream.of(match.teamId(Side.A), match.teamId(Side.B)))
                .filter(java.util.Objects::nonNull)
                .toList());
        Set<UUID> managedTeams = Set.copyOf(rosters.managedBy(playerId));
        Instant now = Instant.now();
        return found.stream()
                .map(match -> MyMatchResponse.from(match, playerId, profiles,
                        pending.getOrDefault(match.getId(), List.of()), looks, managedTeams, now))
                .toList();
    }

    /**
     * One of "my" matches.
     *
     * @param mySide    A or B, the side the player played on; null if they only created it
     * @param canManage the sides whose score and stats the player enters (US-15, US-17): as their
     *                  referent, as a captain or manager of their team (#349), or as the creator
     * @param score       null until somebody enters it
     * @param createdByMe the player created it: they validate it and may delete it (US-16)
     * @param validatedAt when it was validated, by its creator or by the delay; null while not
     * @param validatesAt when it validates itself if its creator does not (72 h after creation)
     * @param maxPlayersPerSide starters plus substitutes: a side with fewer, invitations included,
     *                  has room for a friend (US-54)
     * @param canInvite the match is not played yet and the player created it or plays in it
     * @param canEditLineup the sides whose line-up the player edits now (#210): the ones they
     *                  manage, until kickoff
     * @param canEnterScore the player enters or corrects the score now: not once it is contested or
     *                  agreed on, nor for the opponent team once it is entered (#297)
     * @param canContestScore the player captains or manages the opponent team, and can contest the
     *                  score with the real one (#297)
     * @param scoreContest the contest in progress (#297); null without one
     * @param scoreAgreed both teams agreed on the score, by a contest or "Score correct": it can no
     *                  longer change (#297, #349)
     * @param scoreAnswerBy #349: until when the opponent team answers the score side A entered;
     *                  null when no answer is waited for. The match is not validated before
     * @param canConfirmScore #349: the player captains or manages the opponent team, which must
     *                  answer the score: "Score correct" (or contest it)
     * @param statsToEnter #349: the sides the player manages whose score is entered but whose
     *                  players have no stats yet, while the stats are open (#373): "Saisis les stats de ton équipe"
     * @param declarationsToAnswer #350: the players of the sides the player manages who declared
     *                  their stats and wait for an answer, while the stats are open (#373)
     * @param declarationsAt #394: when the latest of those declarations came in; null without one.
     *                  It ends the key of the news row, so a new declaration shows it again
     * @param statsAsked #373: the player was asked for their stats and has not answered: "T'en as
     *                  mis combien ?"
     * @param statsAskedAt #394: when they were asked; null when not asked. Ends the row's key too
     * @param statsCorrected #373: the manager corrected the stats the player declared, not seen yet
     * @param statsOpen #373: stats can be entered now, from the score to the end of the rating window
     * @param addedToSee someone else put the player in this match (a friend recording it, their
     *                  team's manager, a challenge), and they have not opened it since: "Inscrit à
     *                  un match"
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
            Instant createdAt,
            int maxPlayersPerSide,
            boolean canInvite,
            List<Side> canEditLineup,
            boolean canEnterScore,
            boolean canContestScore,
            MatchResponse.ScoreContest scoreContest,
            boolean scoreAgreed,
            Instant scoreAnswerBy,
            boolean canConfirmScore,
            List<Side> statsToEnter,
            long declarationsToAnswer,
            Instant declarationsAt,
            boolean statsAsked,
            Instant statsAskedAt,
            boolean statsCorrected,
            boolean statsOpen,
            boolean addedToSee) {

        static MyMatchResponse from(Match match, UUID playerId, Map<UUID, PlayerProfile> profiles,
                List<MatchInvitation> pending, Map<UUID, TeamLook> looks, Set<UUID> managedTeams,
                    Instant now) {
            List<Side> canManage = Stream.of(Side.A, Side.B)
                    .filter(side -> match.manages(playerId, side, managedTeams))
                    .toList();
            // #373: the sheet stays open after validation, until the end of the rating window.
            boolean open = match.areStatsOpen(now);
            return new MyMatchResponse(match.getId(), match.getSportCode(), match.getPlayedAt(), match.getLocation(),
                    match.getPlayersPerSide(), side(match, Side.A, profiles, pending, looks),
                    side(match, Side.B, profiles, pending, looks),
                    match.sideOf(playerId).orElse(null), canManage,
                    match.score().map(score -> score.periods()).orElse(null),
                    match.getCreatedBy().equals(playerId), match.validatedAt(Instant.now()).orElse(null),
                    match.validatesAt(), match.getCreatedAt(), match.maxPlayersPerSide(),
                    match.isUpcoming(now) && (match.getCreatedBy().equals(playerId) || match.attended(playerId)),
                    match.isUpcoming(now) ? canManage : List.of(),
                    match.canEnterScore(playerId, now, managedTeams),
                    match.canContestScore(now) && managedTeams.contains(match.teamId(Side.B)),
                    MatchResponse.ScoreContest.of(match),
                    match.getScoreAgreedAt() != null,
                    match.scoreAnswerBy().filter(now::isBefore).orElse(null),
                    match.isAwaitingScoreAnswer(now) && managedTeams.contains(match.teamId(Side.B)),
                    open ? canManage.stream().filter(side -> !match.hasStats(side)).toList() : List.of(),
                    open ? canManage.stream().mapToLong(match::declarationsWaiting).sum() : 0,
                    open ? canManage.stream().map(match::latestDeclarationAt).flatMap(Optional::stream)
                            .max(Comparator.naturalOrder()).orElse(null) : null,
                    open && match.statRequestOf(playerId).isPresent(),
                    open ? match.statRequestOf(playerId).map(StatRequest::getAskedAt).orElse(null) : null,
                    match.statCorrectionOf(playerId).isPresent(),
                    open,
                    match.additionOf(playerId).isPresent());
        }

        private static SideView side(Match match, Side side, Map<UUID, PlayerProfile> profiles,
                List<MatchInvitation> pending, Map<UUID, TeamLook> looks) {
            UUID teamId = match.teamId(side);
            TeamLook look = teamId == null ? null : looks.get(teamId);
            return new SideView(match.sideName(side), match.referentId(side), teamId,
                    look == null ? null : look.crestUrl(), look == null ? null : look.color(),
                    players(match.playerIds(side), profiles),
                    players(pending.stream()
                            .filter(invitation -> invitation.getSide() == side)
                            .map(MatchInvitation::getPlayerId)
                            .toList(), profiles));
        }

        private static List<PlayerView> players(Collection<UUID> ids, Map<UUID, PlayerProfile> profiles) {
            return ids.stream()
                    .map(profiles::get)
                    .filter(java.util.Objects::nonNull)
                    .map(profile -> new PlayerView(profile.id(), profile.displayName(), profile.handle(),
                            profile.photoUrl(), profile.guest(), profile.sex(), profile.deleted()))
                    .toList();
        }
    }

    /**
     * @param name    null when the side uses its default name; the apps translate it
     * @param referentId the player who manages the side; null when the creator does. Stays in the
     *                match: their line-up cannot take them out (#210)
     * @param teamId   the team the side came from (US-53); null for a side composed by hand
     * @param crestUrl the team's crest, relative to the API (#175); null without a team or a crest
     * @param color    the team's colour code; null without a team or a colour
     * @param invited friends invited to this side who have not answered (US-54): each holds a spot
     */
    record SideView(String name, UUID referentId, UUID teamId, String crestUrl, String color, List<PlayerView> players,
            List<PlayerView> invited) {
    }

    /**
     * @param photoUrl relative to the API, null without a photo
     * @param sex      null when not defined (#183), for grammatical agreement
     * @param deleted  the player deleted their account (US-06): shown as "Joueur supprimé", not as a guest
     */
    record PlayerView(UUID id, String displayName, String handle, String photoUrl, boolean guest, Sex sex,
            boolean deleted) {
    }
}
