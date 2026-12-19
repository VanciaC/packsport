package com.packsport.notification.internal.service;

import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

/** The same strings as {@code shared/links.test.ts} in the app: a push and a row open the same place. */
class NewsTargetsTest {

    private static final UUID MATCH = UUID.fromString("11111111-1111-1111-1111-111111111111");
    private static final UUID PLAYER = UUID.fromString("22222222-2222-2222-2222-222222222222");

    @Test
    void writesTheMatchPageAtEachPlace() {
        assertThat(NewsTargets.match(MATCH)).isEqualTo("/match?id=" + MATCH);
        assertThat(NewsTargets.score(MATCH)).isEqualTo("/match?id=" + MATCH + "&focus=score");
        assertThat(NewsTargets.declaration(MATCH, PLAYER))
                .isEqualTo("/match?id=" + MATCH + "&focus=declaration-" + PLAYER);
        assertThat(NewsTargets.myStats(MATCH)).isEqualTo("/match?id=" + MATCH + "&focus=my-stats");
    }

    @Test
    void writesTheRatingOfAMatchOrTheList() {
        assertThat(NewsTargets.rate(List.of(MATCH))).isEqualTo("/rate?match=" + MATCH);
        assertThat(NewsTargets.rate(List.of(MATCH, PLAYER))).isEqualTo("/rate");
    }

    @Test
    void writesTheCardItsBadgesAndItsEditor() {
        assertThat(NewsTargets.card()).isEqualTo("/card");
        assertThat(NewsTargets.badges()).isEqualTo("/card?section=badges");
        assertThat(NewsTargets.rewards()).isEqualTo("/card-look");
    }

    @Test
    void writesTheRowToAnswer() {
        assertThat(NewsTargets.matchInvitation(MATCH)).isEqualTo("/matches?focus=match-invitation-" + MATCH);
        assertThat(NewsTargets.opponentRequest(MATCH)).isEqualTo("/matches?focus=opponent-request-" + MATCH);
        assertThat(NewsTargets.challenge(MATCH)).isEqualTo("/matches?focus=challenge-" + MATCH);
        assertThat(NewsTargets.teamInvitation(MATCH)).isEqualTo("/teams?focus=team-invitation-" + MATCH);
        assertThat(NewsTargets.friendRequest(PLAYER)).isEqualTo("/friends?focus=friend-request-" + PLAYER);
        assertThat(NewsTargets.friends()).isEqualTo("/friends");
    }
}
