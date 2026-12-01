package com.packsport.rating.internal.service;

import com.packsport.rating.internal.model.ManOfTheMatchVote;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

class ManOfTheMatchServiceTest {

    private static final UUID MATCH = UUID.randomUUID();
    private static final Instant NOW = Instant.parse("2026-12-01T20:00:00Z");

    @Test
    void theMostVotedPlayerIsTheManOfTheMatch() {
        UUID zizou = UUID.randomUUID();
        UUID titi = UUID.randomUUID();

        List<UUID> leaders = ManOfTheMatchService.leaders(List.of(
                vote(zizou), vote(zizou), vote(titi)));

        assertThat(leaders).containsExactly(zizou);
    }

    @Test
    void onATieEveryPlayerAtTheTopIs() {
        UUID zizou = UUID.randomUUID();
        UUID titi = UUID.randomUUID();
        UUID other = UUID.randomUUID();

        List<UUID> leaders = ManOfTheMatchService.leaders(List.of(
                vote(zizou), vote(titi), vote(zizou), vote(titi), vote(other)));

        assertThat(leaders).containsExactlyInAnyOrder(zizou, titi);
    }

    @Test
    void nobodyWithoutVotes() {
        assertThat(ManOfTheMatchService.leaders(List.of())).isEmpty();
    }

    private static ManOfTheMatchVote vote(UUID votedId) {
        return new ManOfTheMatchVote(MATCH, UUID.randomUUID(), votedId, NOW);
    }
}
