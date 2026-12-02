package com.packsport.team.internal.model;

import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class TeamChallengeTest {

    private static final Instant NOW = Instant.parse("2026-12-02T12:00:00Z");
    private static final Instant KICKOFF = NOW.plusSeconds(7 * 24 * 3600);
    private static final UUID BLEUS = UUID.randomUUID();
    private static final UUID BOULOT = UUID.randomUUID();
    private static final UUID FARID = UUID.randomUUID();
    private static final UUID ALICE = UUID.randomUUID();

    @Test
    void aChallengeIsPendingUntilKickoffThenExpired() {
        TeamChallenge challenge = challenge();

        assertThat(challenge.statusAt(NOW)).isEqualTo(TeamChallenge.Status.PENDING);
        assertThat(challenge.isOpen(KICKOFF.minusSeconds(1))).isTrue();
        assertThat(challenge.statusAt(KICKOFF)).isEqualTo(TeamChallenge.Status.EXPIRED);
        assertThatThrownBy(() -> challenge.accept(ALICE, UUID.randomUUID(), KICKOFF))
                .isInstanceOf(ChallengeClosedException.class)
                .hasMessageContaining("expired");
    }

    @Test
    void acceptingKeepsTheMatchAndAnswersOnce() {
        TeamChallenge challenge = challenge();
        UUID match = UUID.randomUUID();

        challenge.accept(ALICE, match, NOW);

        assertThat(challenge.statusAt(KICKOFF.plusSeconds(1))).isEqualTo(TeamChallenge.Status.ACCEPTED);
        assertThat(challenge.getMatchId()).isEqualTo(match);
        assertThat(challenge.getAnsweredBy()).isEqualTo(ALICE);
        assertThatThrownBy(() -> challenge.decline(ALICE, NOW))
                .isInstanceOf(ChallengeClosedException.class)
                .hasMessageContaining("accepted already");
    }

    @Test
    void aDeclinedChallengeStaysDeclined() {
        TeamChallenge challenge = challenge();

        challenge.decline(ALICE, NOW);

        assertThat(challenge.statusAt(KICKOFF.plusSeconds(1))).isEqualTo(TeamChallenge.Status.DECLINED);
        assertThat(challenge.getMatchId()).isNull();
    }

    @Test
    void aTeamChallengesAnotherOneToAMatchToCome() {
        assertThatThrownBy(() -> new TeamChallenge(BLEUS, BLEUS, FARID, KICKOFF, null, 5, NOW))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("itself");
        assertThatThrownBy(() -> new TeamChallenge(BOULOT, BLEUS, FARID, NOW, null, 5, NOW))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("to come");
        assertThatThrownBy(() -> new TeamChallenge(BOULOT, BLEUS, FARID, KICKOFF, "x".repeat(101), 5, NOW))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Location");
    }

    @Test
    void aBlankLocationIsNone() {
        assertThat(new TeamChallenge(BOULOT, BLEUS, FARID, KICKOFF, "  ", 5, NOW).getLocation()).isNull();
        assertThat(new TeamChallenge(BOULOT, BLEUS, FARID, KICKOFF, " Le Five ", 5, NOW).getLocation())
                .isEqualTo("Le Five");
    }

    private static TeamChallenge challenge() {
        return new TeamChallenge(BOULOT, BLEUS, FARID, KICKOFF, "Le Five Paris 13", 5, NOW);
    }
}
