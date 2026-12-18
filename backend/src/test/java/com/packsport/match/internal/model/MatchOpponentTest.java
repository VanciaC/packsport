package com.packsport.match.internal.model;

import com.packsport.sport.Score;
import com.packsport.sport.Side;
import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** #270: an app team invited as the opponent of a leisure match. */
class MatchOpponentTest {

    private static final Instant PLAYED_AT = Instant.now().minus(Duration.ofHours(2));
    private static final UUID CREATOR = UUID.randomUUID();
    private static final UUID OPPONENT_TEAM = UUID.randomUUID();

    @Test
    void anOpponentTeamWaitedForCountsAsCompleteAndBlocksValidation() {
        Instant now = Instant.now();
        Match match = waitingForOpponent(now);

        assertThat(match.isAwaitingOpponent()).isTrue();
        assertThat(match.opponentAnswerBy()).contains(now.plus(Match.OPPONENT_ANSWER_DELAY));
        assertThat(match.isVerified()).isFalse();
        // The score can be entered: side B counts as complete until the team answers.
        match.recordScore(Score.of(3, 2), CREATOR, now);
        assertThatThrownBy(() -> match.validate(CREATOR, now))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("opponent team");
        // Not even by the delay: it would open the ratings with an empty side.
        assertThat(match.validatedAt(now.plus(Match.VALIDATION_DELAY).plusSeconds(1))).isEmpty();
    }

    @Test
    void sideBMustBeEmptyAndHaveATeam() {
        Match byHand = new Match("FOOTBALL", PLAYED_AT, null, 5, 0, CREATOR,
                new Lineup(null, players(5)), new Lineup("Les Lions", players(5)));
        assertThatThrownBy(() -> byHand.awaitOpponent(Instant.now()))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("no team");
    }

    @Test
    void acceptingPutsThePlayersTickedOnSideBAndVerifiesTheMatch() {
        Instant now = Instant.now();
        Match match = waitingForOpponent(now);
        List<UUID> lions = players(6);

        match.acceptOpponent(lions, List.of(), lions.getFirst(), now.plusSeconds(60));

        assertThat(match.playerIds(Side.B)).containsExactlyInAnyOrderElementsOf(lions);
        assertThat(match.referentId(Side.B)).isEqualTo(lions.getFirst());
        assertThat(match.isAwaitingOpponent()).isFalse();
        assertThat(match.isVerified()).isTrue();
        assertThat(match.teamId(Side.B)).isEqualTo(OPPONENT_TEAM);
    }

    @Test
    void aManagerWhoDidNotPlayStillManagesTheSideNotTheCreator() {
        Instant now = Instant.now();
        Match match = waitingForOpponent(now);
        UUID captain = UUID.randomUUID();

        match.acceptOpponent(players(5), List.of(), captain, now);

        // #349: no referent, since they did not play, but the team's captain and managers manage it.
        assertThat(match.referentId(Side.B)).isNull();
        assertThat(match.manages(captain, Side.B, List.of(OPPONENT_TEAM))).isTrue();
        assertThat(match.manages(CREATOR, Side.B)).isFalse();
        assertThat(match.manages(CREATOR, Side.A)).isTrue();
    }

    @Test
    void guestsMakeUpTheFormatWhenFewerMembersPlayed() {
        Instant now = Instant.now();
        Match match = waitingForOpponent(now);
        List<UUID> ticked = players(3);
        List<UUID> guests = players(2);

        match.acceptOpponent(ticked, guests, null, now);

        assertThat(match.playerIds(Side.B)).hasSize(5).containsAll(ticked).containsAll(guests);
        assertThat(match.isVerified()).isTrue();
    }

    @Test
    void theTeamTicksAtLeastOneAndAtMostTheSubstitutes() {
        Instant now = Instant.now();
        Match match = waitingForOpponent(now);

        assertThatThrownBy(() -> match.acceptOpponent(List.of(), players(5), null, now))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("between 1 and 7");
        assertThatThrownBy(() -> match.acceptOpponent(players(8), List.of(), null, now))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> match.acceptOpponent(players(3), players(1), null, now))
                .as("guests must make up the format")
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void aPlayerOfSideACannotBeTickedForSideB() {
        Instant now = Instant.now();
        Match match = waitingForOpponent(now);
        List<UUID> ticked = Stream.concat(players(4).stream(), Stream.of(CREATOR)).toList();

        assertThatThrownBy(() -> match.acceptOpponent(ticked, List.of(), null, now))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("side A");
    }

    @Test
    void theRequestCannotBeAnsweredOnceExpired() {
        Instant sent = Instant.now();
        Match match = waitingForOpponent(sent);
        Instant late = sent.plus(Match.OPPONENT_ANSWER_DELAY);

        assertThat(match.canOpponentAnswer(late)).isFalse();
        assertThatThrownBy(() -> match.acceptOpponent(players(5), List.of(), null, late))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("no longer");
    }

    @Test
    void composedByHandTheSideKeepsItsNameLosesItsTeamAndTheMatchIsNotVerified() {
        Instant now = Instant.now();
        Match match = waitingForOpponent(now);
        List<UUID> guests = players(5);

        match.composeOpponentByHand(guests);

        assertThat(match.sideName(Side.B)).isEqualTo("Les Lions");
        assertThat(match.teamId(Side.B)).isNull();
        assertThat(match.playerIds(Side.B)).containsExactlyInAnyOrderElementsOf(guests);
        assertThat(match.isAwaitingOpponent()).isFalse();
        assertThat(match.isVerified()).isFalse();
        // Complete again: the creator can validate.
        match.recordScore(Score.of(1, 0), CREATOR, now, Map.of());
        match.validate(CREATOR, now);
        assertThat(match.isValidated(now)).isTrue();
    }

    @Test
    void nobodyIsInvitedToSideBWhileItsTeamHasNotAnswered() {
        Instant now = Instant.now();
        Match match = waitingForOpponent(now);

        assertThatThrownBy(() -> match.addPlayer(UUID.randomUUID(), Side.B, now))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("waits for its team");
    }

    @Test
    void aMatchAgainstAConfirmedTeamIsVerifiedOneComposedByHandIsNot() {
        Match challenge = new Match("FOOTBALL", PLAYED_AT, null, 5, 0, CREATOR,
                new Lineup("Les Bleus", players(5), null, UUID.randomUUID()),
                new Lineup("Les Lions", players(5), null, OPPONENT_TEAM));
        Match byHand = new Match("FOOTBALL", PLAYED_AT, null, 5, 0, CREATOR,
                new Lineup("Les Bleus", players(5), null, UUID.randomUUID()), new Lineup(null, players(5)));

        assertThat(challenge.isVerified()).isTrue();
        assertThat(byHand.isVerified()).isFalse();
    }

    /** Alice's side of five, against the Lions invited by their code: side B empty, counted complete. */
    private static Match waitingForOpponent(Instant sent) {
        List<UUID> sideA = Stream.concat(Stream.of(CREATOR), players(4).stream()).toList();
        Match match = new Match("FOOTBALL", PLAYED_AT, null, 5, 2, CREATOR,
                new Lineup("Les Bleus", sideA, null, null),
                new Lineup("Les Lions", List.of(), null, OPPONENT_TEAM, 5));
        match.awaitOpponent(sent);
        return match;
    }

    private static List<UUID> players(int count) {
        return Stream.generate(UUID::randomUUID).limit(count).toList();
    }
}
