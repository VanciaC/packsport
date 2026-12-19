package com.packsport.team.internal.service;

import com.packsport.center.CenterDirectory;
import com.packsport.center.CenterSummary;
import com.packsport.match.MatchScheduler;
import com.packsport.match.TeamMatch;
import com.packsport.player.PlayerDirectory;
import com.packsport.player.PlayerProfile;
import com.packsport.sport.SportCatalog;
import com.packsport.sport.SportConfig;
import com.packsport.sport.UnknownSportException;
import com.packsport.team.TeamNotice;
import com.packsport.team.internal.model.ChallengeClosedException;
import com.packsport.team.internal.model.Team;
import com.packsport.team.internal.model.TeamChallenge;
import com.packsport.team.internal.model.TeamMember;
import com.packsport.team.internal.repository.TeamChallengeRepository;
import com.packsport.team.internal.repository.TeamRepository;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.util.Collection;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/**
 * Challenges between teams (US-53): a member of a team invites another team to a match to come,
 * any member of that team accepts or declines, and accepting creates the match through the match
 * module, each side filled from its team and managed by the one who sent or accepted.
 */
@Service
@Transactional(readOnly = true)
public class TeamChallengeService {

    /** How long a challenge sent stays in its sender's list after kickoff, with what became of it. */
    static final Duration SENT_KEPT = Duration.ofDays(7);

    private final TeamChallengeRepository challenges;
    private final TeamRepository teams;
    private final SportCatalog sports;
    private final PlayerDirectory players;
    private final MatchScheduler matches;
    private final CenterDirectory centers;
    private final ApplicationEventPublisher events;

    public TeamChallengeService(TeamChallengeRepository challenges, TeamRepository teams, SportCatalog sports,
            PlayerDirectory players, MatchScheduler matches, CenterDirectory centers,
            ApplicationEventPublisher events) {
        this.centers = centers;
        this.events = events;
        this.challenges = challenges;
        this.teams = teams;
        this.sports = sports;
        this.players = players;
        this.matches = matches;
    }

    /**
     * A member of a team challenges another team.
     *
     * @return the challenge, or empty if no team has {@code teamId}
     * @throws NotTeamMemberException   if the sender is not a member of the team
     * @throws IllegalArgumentException if the opponent does not exist, plays another sport, is the
     *                                  same team, the format is not the sport's, the match is not to
     *                                  come, or no center has the id
     */
    @Transactional
    public Optional<ChallengeView> send(SendChallenge command) {
        return teams.findById(command.teamId()).map(team -> {
            if (!team.isMember(command.sentBy())) {
                throw new NotTeamMemberException();
            }
            Team opponent = teams.findById(command.opponentId())
                    .orElseThrow(() -> new IllegalArgumentException("No team has the id " + command.opponentId()));
            if (!opponent.getSportCode().equals(team.getSportCode())) {
                throw new IllegalArgumentException("Both teams must play the same sport");
            }
            SportConfig sport = sport(team);
            int playersPerSide = command.playersPerSide() == null ? sport.playersPerSide() : command.playersPerSide();
            if (!sport.allowsFormat(playersPerSide)) {
                throw new IllegalArgumentException(playersPerSide + " players per side is not a format of "
                        + sport.code() + ", choose one of " + sport.formats());
            }
            TeamChallenge challenge = new TeamChallenge(team.getId(), opponent.getId(), command.sentBy(),
                    command.playedAt(), command.location(), playersPerSide, Instant.now());
            if (command.centerId() != null) {
                CenterSummary center = centers.find(command.centerId()).orElseThrow(
                        () -> new IllegalArgumentException("No center has the id " + command.centerId()));
                challenge.playAt(center.id(), center.label());
            }
            challenges.save(challenge);
            // #382: every member of the challenged team sees it in "Mes matchs".
            events.publishEvent(new TeamNotice.Challenged(challenge.getId(), team.getName(), opponent.getName(),
                    opponent.getMembers().stream().map(TeamMember::getPlayerId)
                            .filter(id -> !id.equals(command.sentBy())).toList()));
            return view(challenge, Map.of(team.getId(), team, opponent.getId(), opponent), Instant.now());
        });
    }

    /** The challenges the player's teams received and have not answered, soonest match first. */
    public List<ChallengeView> received(UUID playerId) {
        Instant now = Instant.now();
        List<UUID> mine = teams.findByMember(playerId).stream().map(Team::getId).toList();
        return views(mine.isEmpty() ? List.of() : challenges.findOpenTo(mine, now), now);
    }

    /**
     * The challenges the player's teams sent, whatever became of them, until a week after kickoff;
     * latest sent first.
     */
    public List<ChallengeView> sent(UUID playerId) {
        Instant now = Instant.now();
        List<UUID> mine = teams.findByMember(playerId).stream().map(Team::getId).toList();
        return views(mine.isEmpty() ? List.of() : challenges.findSentBy(mine, now.minus(SENT_KEPT)), now);
    }

    /**
     * A member of the challenged team accepts: the match is created, side A from the challenging
     * team managed by the sender, side B from the challenged team managed by this player.
     *
     * @return the challenge, with its match, or empty if no challenge has this id
     * @throws NotTeamMemberException   if the player is not a member of the challenged team
     * @throws ChallengeClosedException if it was answered, or kickoff has passed
     */
    @Transactional
    public Optional<ChallengeView> accept(UUID challengeId, UUID playerId) {
        return challenges.findById(challengeId).map(challenge -> {
            Map<UUID, Team> both = teamsOf(List.of(challenge));
            Team challenger = both.get(challenge.getChallengerTeamId());
            Team challenged = both.get(challenge.getChallengedTeamId());
            if (!challenged.isMember(playerId)) {
                throw new NotTeamMemberException();
            }
            Instant now = Instant.now();
            // Checked before the match is created, not only by the entity at the end.
            if (!challenge.isOpen(now)) {
                throw new ChallengeClosedException(challenge.statusAt(now));
            }
            int max = challenge.getPlayersPerSide() + sport(challenger).maxSubstitutes();
            List<UUID> sideA = ChallengeLineup.players(challenger, challenge.getSentBy(), Set.of(), max);
            List<UUID> sideB = ChallengeLineup.players(challenged, playerId, new HashSet<>(sideA), max);
            List<String> names = ChallengeLineup.names(challenger, challenged);
            UUID matchId = matches.scheduleTeamMatch(new TeamMatch(challenger.getSportCode(),
                    challenge.getPlayedAt(), challenge.getLocation(), challenge.getCenterId(),
                    challenge.getPlayersPerSide(),
                    challenge.getSentBy(),
                    new TeamMatch.Side(challenger.getId(), names.get(0), sideA,
                            sideA.contains(challenge.getSentBy()) ? challenge.getSentBy() : null),
                    new TeamMatch.Side(challenged.getId(), names.get(1), sideB,
                            sideB.contains(playerId) ? playerId : null)));
            // Managed entity: the answer is written at commit, with the match.
            challenge.accept(playerId, matchId, now);
            return view(challenge, both, now);
        });
    }

    /**
     * A member of the challenged team declines it, or a member of the challenging team takes it
     * back while nobody answered: it is then deleted.
     *
     * @return false if no challenge has this id
     * @throws NotTeamMemberException if the player is in neither team
     * @throws ChallengeClosedException if it was answered, or kickoff has passed
     */
    @Transactional
    public boolean decline(UUID challengeId, UUID playerId) {
        return challenges.findById(challengeId).map(challenge -> {
            Map<UUID, Team> both = teamsOf(List.of(challenge));
            Instant now = Instant.now();
            if (both.get(challenge.getChallengedTeamId()).isMember(playerId)) {
                challenge.decline(playerId, now);
            } else if (both.get(challenge.getChallengerTeamId()).isMember(playerId)) {
                if (!challenge.isOpen(now)) {
                    throw new ChallengeClosedException(challenge.statusAt(now));
                }
                challenges.delete(challenge);
            } else {
                throw new NotTeamMemberException();
            }
            return true;
        }).orElse(false);
    }

    private SportConfig sport(Team team) {
        return sports.findActive(team.getSportCode())
                .orElseThrow(() -> new UnknownSportException(team.getSportCode()));
    }

    private List<ChallengeView> views(List<TeamChallenge> list, Instant now) {
        Map<UUID, Team> byId = teamsOf(list);
        Map<UUID, PlayerProfile> senders = players.findProfiles(
                list.stream().map(TeamChallenge::getSentBy).collect(Collectors.toSet()));
        return list.stream()
                .map(challenge -> new ChallengeView(challenge, byId.get(challenge.getChallengerTeamId()),
                        byId.get(challenge.getChallengedTeamId()), senders.get(challenge.getSentBy()),
                        challenge.statusAt(now)))
                .toList();
    }

    private ChallengeView view(TeamChallenge challenge, Map<UUID, Team> byId, Instant now) {
        return new ChallengeView(challenge, byId.get(challenge.getChallengerTeamId()),
                byId.get(challenge.getChallengedTeamId()),
                players.findProfile(challenge.getSentBy()).orElse(null), challenge.statusAt(now));
    }

    private Map<UUID, Team> teamsOf(Collection<TeamChallenge> list) {
        Set<UUID> ids = list.stream()
                .flatMap(challenge -> Stream.of(challenge.getChallengerTeamId(), challenge.getChallengedTeamId()))
                .collect(Collectors.toSet());
        return teams.findAllById(ids).stream().collect(Collectors.toMap(Team::getId, Function.identity()));
    }
}
