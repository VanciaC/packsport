package com.packsport.match.internal.service;

import com.packsport.center.CenterDirectory;
import com.packsport.center.CenterSummary;
import com.packsport.friend.FriendDirectory;
import com.packsport.match.TeamRosters;
import com.packsport.match.internal.model.Lineup;
import com.packsport.match.internal.model.Match;
import com.packsport.match.internal.model.MatchInvitation;
import com.packsport.match.internal.repository.MatchInvitationRepository;
import com.packsport.match.internal.repository.MatchRepository;
import com.packsport.player.PlayerDirectory;
import com.packsport.sport.InvalidScoreException;
import com.packsport.sport.Side;
import com.packsport.sport.InvalidStatsException;
import com.packsport.sport.SportCatalog;
import com.packsport.sport.SportConfig;
import com.packsport.sport.SportRules;
import com.packsport.sport.UnknownSportException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Collection;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import java.util.stream.Stream;

@Service
@Transactional(readOnly = true)
public class MatchService {

    private final MatchRepository matches;
    private final SportCatalog sports;
    private final PlayerDirectory players;
    private final CenterDirectory centers;
    private final MatchInvitationRepository invitations;
    private final FriendDirectory friends;
    private final TeamRosters rosters;
    private final OpponentFallback opponentFallback;
    private final MatchNotices notices;

    public MatchService(MatchRepository matches, SportCatalog sports, PlayerDirectory players,
            CenterDirectory centers, MatchInvitationRepository invitations, FriendDirectory friends,
            TeamRosters rosters, OpponentFallback opponentFallback, MatchNotices notices) {
        this.notices = notices;
        this.matches = matches;
        this.sports = sports;
        this.players = players;
        this.centers = centers;
        this.invitations = invitations;
        this.friends = friends;
        this.rosters = rosters;
        this.opponentFallback = opponentFallback;
    }

    /**
     * A player records a match from "Enregistrer un match" (#269). Nobody is put in a match
     * without their say: the creator's friends (who can withdraw), the members of the team a side
     * was filled with, and guests (who have no account) are registered directly; any other player
     * is invited to their side instead ("As-tu joué ce match ?" once played) and joins only if
     * they accept, within {@link MatchInvitation#ANSWER_DELAY}. Rules as for {@link #createPickup}.
     * <p>
     * #270: side A may come from one of the creator's teams. Side B may be another team of the app,
     * picked by its code: it is invited as the opponent and says who played, so side B is sent
     * empty and named after the team; until it answers, the match waits.
     *
     * @return the match and the invitations sent
     * @throws IllegalArgumentException if side A's team is not one of the creator's, or side B's
     *                                  team is unknown, of another sport, the creator's own, or
     *                                  comes with players
     */
    @Transactional
    public RecordedMatch createByPlayer(CreatePickupMatch command) {
        UUID creator = command.createdBy();
        UUID ownTeam = command.sideA().teamId();
        if (ownTeam != null && !rosters.isMember(ownTeam, creator)) {
            throw new IllegalArgumentException("Side A can only come from one of your teams");
        }
        Optional<TeamRosters.Roster> opponent = Optional.ofNullable(command.sideB().teamId())
                .map(teamId -> opponentTeam(teamId, command));
        SideEntry sideB = opponent
                .map(team -> new SideEntry(team.name(), List.of(), List.of(), null, team.id()))
                .orElse(command.sideB());
        // Unknown players first: an invitation to no one would fail on the database.
        Set<UUID> missing = players.findMissing(Stream.of(command.sideA(), command.sideB())
                .flatMap(side -> side.playerIds().stream())
                .collect(Collectors.toSet()));
        if (!missing.isEmpty()) {
            throw new UnknownPlayersException(missing);
        }
        List<UUID> invitedA = toInvite(command.sideA(), creator);
        List<UUID> invitedB = toInvite(sideB, creator);
        Match match = create(new CreatePickupMatch(command.sportCode(), command.playedAt(),
                command.location(), command.centerId(), command.playersPerSide(), command.maxSubstitutes(),
                creator, without(command.sideA(), invitedA), without(sideB, invitedB)),
                invitedA.size(), invitedB.size(), opponent.isPresent());
        Instant now = Instant.now();
        List<MatchInvitation> sent = new ArrayList<>();
        invitedA.forEach(id -> sent.add(new MatchInvitation(match.getId(), id, Side.A, creator, now)));
        invitedB.forEach(id -> sent.add(new MatchInvitation(match.getId(), id, Side.B, creator, now)));
        List<MatchInvitation> saved = invitations.saveAll(sent);
        // #382: heard once the match is committed. Friends and team members are put in at once:
        // they are told they were.
        notices.invited(saved);
        noteAdded(match, creator, now);
        opponent.ifPresent(team -> notices.opponentDeclared(match, team));
        return new RecordedMatch(match, saved);
    }

    /**
     * US-53: a match between two teams, set up when a challenge is accepted. Its players are told
     * they were put in it.
     */
    @Transactional
    public Match createForTeams(CreatePickupMatch command) {
        Match match = createPickup(command);
        noteAdded(match, command.createdBy(), Instant.now());
        return match;
    }

    /** Every player of the match but {@code by} hears that {@code by} put them in it. */
    private void noteAdded(Match match, UUID by, Instant now) {
        // Guests have no account to be told with.
        List<UUID> everyone = Stream.of(Side.A, Side.B)
                .flatMap(side -> match.playerIds(side).stream())
                .filter(playerId -> !players.isGuest(playerId))
                .toList();
        notices.added(match, match.noteAdded(everyone, by, now), by, now);
    }

    /** #270: the team invited as the opponent, checked. */
    private TeamRosters.Roster opponentTeam(UUID teamId, CreatePickupMatch command) {
        TeamRosters.Roster team = rosters.find(teamId)
                .orElseThrow(() -> new IllegalArgumentException("No team has the id " + teamId));
        if (team.memberIds().contains(command.createdBy())) {
            throw new IllegalArgumentException("One of your teams cannot be the opponent");
        }
        if (!team.sportCode().equals(command.sportCode())) {
            throw new IllegalArgumentException("The opponent team plays another sport");
        }
        if (!command.sideB().playerIds().isEmpty() || !command.sideB().guestNames().isEmpty()) {
            throw new IllegalArgumentException("The opponent team says who played: send side B without players");
        }
        return team;
    }

    /** The players of a side who need to accept: neither the creator, a friend, a team mate nor a guest. */
    private List<UUID> toInvite(SideEntry side, UUID creator) {
        return side.playerIds().stream()
                .distinct()
                .filter(id -> !id.equals(creator))
                .filter(id -> !friends.areFriends(creator, id))
                .filter(id -> !rosters.isMember(side.teamId(), id))
                .filter(id -> !players.isGuest(id))
                .toList();
    }

    private static SideEntry without(SideEntry side, List<UUID> invited) {
        List<UUID> kept = side.playerIds().stream().filter(id -> !invited.contains(id)).toList();
        // The referent enters the side's stats: someone who has not accepted cannot.
        UUID referent = invited.contains(side.referentId()) ? null : side.referentId();
        return new SideEntry(side.name(), kept, side.guestNames(), referent, side.teamId());
    }

    /**
     * Withdraws a player from a match they were registered to (#269, "Me retirer de ce match").
     *
     * @return the match, or empty if no match has this id
     * @throws IllegalArgumentException if the player is not in it or created it
     * @throws com.packsport.match.MatchValidatedException once it is validated
     */
    @Transactional
    public Optional<Match> withdraw(UUID matchId, UUID playerId) {
        return matches.findById(matchId).map(match -> {
            match.withdraw(playerId, Instant.now());
            return match;
        });
    }

    /** The invitations of a match that still hold their spot, by side. */
    private Map<Side, Long> openInvitations(Match match, Instant now) {
        return invitations.findByMatchIdOrderByCreatedAt(match.getId()).stream()
                .filter(invitation -> invitation.isOpen(match, now))
                .collect(Collectors.groupingBy(MatchInvitation::getSide, Collectors.counting()));
    }

    /**
     * Creates a match between players chosen directly, without teams (US-19).
     * The format defaults to the sport's configuration, must be one the sport allows
     * (US-13), and is copied into the match.
     * Guests named on each side are created as players without an account (US-12).
     *
     * @throws UnknownSportException    if the sport is not active
     * @throws UnknownPlayersException  if a player id, the creator included, matches no player
     * @throws IllegalArgumentException if the format is not allowed, a match rule is broken,
     *                                  the creator or a referent is a guest, or no center has the id
     */
    @Transactional
    public Match createPickup(CreatePickupMatch command) {
        return create(command, 0, 0, false);
    }

    /**
     * @param invitedA       players invited to side A who count towards its size until they answer
     * @param awaitOpponent  side B is an app team invited as the opponent (#270): empty, it counts
     *                       as complete until the team says who played
     */
    private Match create(CreatePickupMatch command, int invitedA, int invitedB, boolean awaitOpponent) {
        // An inactive center is accepted: the team challenge that picked it may be a week old.
        Optional<CenterSummary> center = Optional.ofNullable(command.centerId()).map(id -> centers.find(id)
                .orElseThrow(() -> new IllegalArgumentException("No center has the id " + id)));
        SportConfig sport = sports.findActive(command.sportCode())
                .orElseThrow(() -> new UnknownSportException(command.sportCode()));

        int playersPerSide = Optional.ofNullable(command.playersPerSide()).orElse(sport.playersPerSide());
        if (!sport.allowsFormat(playersPerSide)) {
            throw new IllegalArgumentException(playersPerSide + " players per side is not a format of "
                    + sport.code() + ", choose one of " + sport.formats());
        }

        Set<UUID> existingIds = Stream.of(command.sideA(), command.sideB())
                .flatMap(side -> side.playerIds().stream())
                .collect(Collectors.toCollection(LinkedHashSet::new));
        if (command.createdBy() != null) {
            existingIds.add(command.createdBy());
        }
        Set<UUID> missing = players.findMissing(existingIds);
        if (!missing.isEmpty()) {
            throw new UnknownPlayersException(missing);
        }
        // Guests don't use the app (US-12): they can't manage a match.
        if (command.createdBy() != null && players.isGuest(command.createdBy())) {
            throw new IllegalArgumentException("A guest cannot create a match");
        }
        Stream.of(command.sideA(), command.sideB())
                .map(SideEntry::referentId)
                .filter(referentId -> referentId != null && players.isGuest(referentId))
                .findAny()
                .ifPresent(referentId -> {
                    throw new IllegalArgumentException("A guest cannot be a side referent");
                });

        // Guests are saved in this transaction: if the match breaks a rule below,
        // the exception rolls them back with it.
        Match match = new Match(
                sport.code(),
                command.playedAt(),
                command.location(),
                playersPerSide,
                Optional.ofNullable(command.maxSubstitutes()).orElse(sport.maxSubstitutes()),
                command.createdBy(),
                toLineup(command.sideA(), invitedA),
                toLineup(command.sideB(), awaitOpponent ? playersPerSide : invitedB));
        if (awaitOpponent) {
            match.awaitOpponent(Instant.now());
        }
        center.ifPresent(found -> match.playAt(found.id(), found.label()));
        return matches.save(match);
    }

    private Lineup toLineup(SideEntry side, int invited) {
        List<UUID> playerIds = new ArrayList<>(side.playerIds());
        side.guestNames().forEach(name -> playerIds.add(players.registerGuest(name)));
        return new Lineup(side.name(), playerIds, side.referentId(), side.teamId(), invited);
    }

    /**
     * Enters or replaces the final score of a match (US-15). Only a side's manager
     * (its referent, its team's captain or managers, #349, or the creator) can do it.
     *
     * @return the updated match, or empty if no match has this id
     * @throws InvalidScoreException    if the score is not possible in the match's sport
     * @throws InvalidStatsException    if stats already entered don't fit the new score (fix them first)
     * @throws IllegalArgumentException if the player manages no side or the match is not played yet
     */
    @Transactional
    public Optional<Match> recordScore(UUID matchId, RecordScore command) {
        return matches.findById(matchId).map(match -> {
            SportRules rules = sports.rulesFor(match.getSportCode());
            rules.validate(command.score());
            rules.validateStatTotals(command.score(), match.statTotals());
            // Each player's stats must still fit a lower score (their goals and assists).
            match.statsByPlayer().forEach((player, stats) ->
                    rules.validatePlayerStats(command.score(), match.sideOf(player).orElseThrow(), stats));
            // No save() needed: the match is managed, Hibernate writes the changes at commit.
            Instant now = Instant.now();
            opponentFallback.settleIfExpired(match, now);
            match.recordScore(command.score(), command.enteredBy(), now, openInvitations(match, now),
                    rosters.managedBy(command.enteredBy()));
            notices.scoreRecorded(match, command.enteredBy(), now);
            return match;
        });
    }

    /**
     * Enters or replaces the stats of one player (US-17), after the score. Only the
     * manager of the player's side (its referent, its team's captain or managers, #349, or the
     * creator) can do it.
     *
     * @return the updated match, or empty if no match has this id
     * @throws InvalidStatsException    if a stat is unknown for the sport, a required one is missing,
     *                                  or the side's totals exceed what the score allows
     * @throws IllegalArgumentException if the player did not attend, the author does not manage
     *                                  the player's side, the score is missing or a value is negative
     */
    @Transactional
    public Optional<Match> recordPlayerStats(UUID matchId, UUID playerId, RecordPlayerStats command) {
        return matches.findById(matchId).map(match -> {
            SportRules rules = checkPlayerStats(match, playerId, command.stats());
            // The match checks the totals with the sport's rule before changing anything.
            // #349: the captain and managers of the side's team enter its stats too.
            Instant now = Instant.now();
            match.recordPlayerStats(playerId, command.stats(), command.enteredBy(),
                    rosters.managedBy(command.enteredBy()), now, rules::validateStatTotals);
            notices.statsRecorded(match, playerId, now);
            return match;
        });
    }

    /**
     * #350: a player of the match declares their own stats, for the manager of their side to
     * accept or correct.
     *
     * @return the updated match, or empty if no match has this id
     * @throws InvalidStatsException    if a stat is unknown for the sport, or the player's stats
     *                                  exceed what their side's score allows
     * @throws IllegalArgumentException if the player is not in the match, or the score is missing
     */
    @Transactional
    public Optional<Match> declareStats(UUID matchId, UUID playerId, Map<String, Integer> stats) {
        return matches.findById(matchId).map(match -> {
            checkPlayerStats(match, playerId, stats);
            match.declareStats(playerId, stats, Instant.now());
            notices.statsDeclared(match, playerId);
            return match;
        });
    }

    /**
     * #350: the manager of the player's side accepts their declaration, checked again against the
     * score and the side's totals as if entered by hand.
     *
     * @return the updated match, or empty if no match has this id
     * @throws InvalidStatsException    if the stats no longer fit the score or the side's totals
     * @throws IllegalArgumentException if nothing is declared, or the author does not manage the side
     */
    @Transactional
    public Optional<Match> acceptDeclaration(UUID matchId, UUID playerId, UUID by) {
        return matches.findById(matchId).map(match -> {
            Map<String, Integer> declared = match.declarationOf(playerId)
                    .orElseThrow(() -> new IllegalArgumentException("This player has no stats waiting for an answer"));
            SportRules rules = checkPlayerStats(match, playerId, declared);
            match.acceptDeclaration(playerId, by, rosters.managedBy(by), Instant.now(), rules::validateStatTotals);
            return match;
        });
    }

    /**
     * #350: the manager of the player's side turns their declaration down.
     *
     * @return the updated match, or empty if no match has this id
     * @throws IllegalArgumentException if nothing is declared, or the author does not manage the side
     */
    @Transactional
    public Optional<Match> declineDeclaration(UUID matchId, UUID playerId, UUID by) {
        return matches.findById(matchId).map(match -> {
            match.declineDeclaration(playerId, by, rosters.managedBy(by), Instant.now());
            return match;
        });
    }

    /**
     * #373: the manager of a side asks some of its players for their stats ("Lui demander", or
     * "Demander aux N joueurs restants" with several), all or none.
     *
     * @return the updated match, or empty if no match has this id
     * @throws IllegalArgumentException if no player is given, one is a guest (no account to answer
     *                                  with), or as for {@link Match#askStats}
     */
    @Transactional
    public Optional<Match> askStats(UUID matchId, Collection<UUID> playerIds, UUID by) {
        if (playerIds.isEmpty()) {
            throw new IllegalArgumentException("Choose the players to ask");
        }
        if (playerIds.stream().anyMatch(players::isGuest)) {
            throw new IllegalArgumentException("A guest has no account to answer: fill in their stats yourself");
        }
        return matches.findById(matchId).map(match -> {
            Instant now = Instant.now();
            Collection<UUID> managed = rosters.managedBy(by);
            playerIds.forEach(playerId -> match.askStats(playerId, by, managed, now));
            notices.statsAsked(match, playerIds);
            return match;
        });
    }

    /** The player opened the match someone else put them in: it is no longer news. */
    @Transactional
    public Optional<Match> seeAddition(UUID matchId, UUID playerId) {
        return matches.findById(matchId).map(match -> {
            match.seeAddition(playerId);
            return match;
        });
    }

    /**
     * #373: the player has seen that their declared stats were corrected.
     *
     * @return the updated match, or empty if no match has this id
     */
    @Transactional
    public Optional<Match> seeStatCorrection(UUID matchId, UUID playerId) {
        return matches.findById(matchId).map(match -> {
            match.seeStatCorrection(playerId);
            return match;
        });
    }

    /**
     * The sport's rules for one player's stats: known codes, required ones, and what their side's
     * score allows when there is one (the match refuses stats without it).
     */
    private SportRules checkPlayerStats(Match match, UUID playerId, Map<String, Integer> stats) {
        SportConfig sport = sports.findActive(match.getSportCode())
                .orElseThrow(() -> new UnknownSportException(match.getSportCode()));
        Set<String> knownCodes = sport.stats().stream().map(SportConfig.Stat::code).collect(Collectors.toSet());
        Set<String> unknownCodes = new LinkedHashSet<>(stats.keySet());
        unknownCodes.removeAll(knownCodes);
        if (!unknownCodes.isEmpty()) {
            throw new InvalidStatsException("Unknown stats for " + sport.code() + ": " + unknownCodes);
        }
        SportRules rules = sports.rulesFor(match.getSportCode());
        rules.validatePlayerStats(stats);
        match.score().ifPresent(score -> match.sideOf(playerId).ifPresent(side ->
                rules.validatePlayerStats(score, side, stats)));
        return rules;
    }

    /**
     * US-16: the creator validates the score and the stats of a match; nothing changes after.
     *
     * @return the validated match, or empty if no match has this id
     * @throws IllegalArgumentException if the player is not the creator, there is no score yet, a
     *                                  side is not complete, or an invited player has not answered
     *                                  (#269: the lineup is final once validated)
     * @throws com.packsport.match.MatchValidatedException if it is already validated
     */
    @Transactional
    public Optional<Match> validate(UUID matchId, UUID by) {
        return matches.findById(matchId).map(match -> {
            Instant now = Instant.now();
            opponentFallback.settleIfExpired(match, now);
            if (!openInvitations(match, now).isEmpty()) {
                throw new IllegalArgumentException("Wait for the invited players to answer, or cancel their invitation");
            }
            match.validate(by, now);
            return match;
        });
    }

    /**
     * US-16: the creator deletes a leisure match, validated or not, to recreate it. Its players
     * present, stats and the ratings given on it go with it: the database cascades from the
     * match (match_player, match_player_stat, player_rating).
     *
     * @return false if no match has this id
     * @throws NotMatchCreatorException if the player is not the creator
     */
    @Transactional
    public boolean delete(UUID matchId, UUID by) {
        return matches.findById(matchId).map(match -> {
            if (!match.getCreatedBy().equals(by)) {
                throw new NotMatchCreatorException();
            }
            matches.delete(match);
            // Written now, inside the transaction: the cascades of the database run here.
            matches.flush();
            return true;
        }).orElse(false);
    }

    /** "Mes matchs" (US-13): the matches the player played in or created, latest first. */
    public List<Match> findPlayedOrCreatedBy(UUID playerId) {
        return matches.findPlayedOrCreatedBy(playerId);
    }

    public Optional<Match> findById(UUID id) {
        return matches.findById(id);
    }

    public long count() {
        return matches.count();
    }
}
