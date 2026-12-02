package com.packsport.team.internal.model;

import org.junit.jupiter.api.Test;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class TeamTest {

    private static final UUID CREATOR = UUID.randomUUID();

    @Test
    void aTeamHasAHandleOfItsNameAndTag() {
        Team team = new Team("FOOTBALL", " Les Bleus ", null, CREATOR, "X4K");

        assertThat(team.handle()).isEqualTo("Les Bleus#X4K");
        assertThatThrownBy(() -> new Team("FOOTBALL", "Les Bleus", null, CREATOR, "x4k"))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> new Team("FOOTBALL", "Les Bleus", null, CREATOR, null))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void creatorBecomesTheOnlyCaptain() {
        Team team = new Team("FOOTBALL", "Les Bleus du mercredi", TeamColor.BLUE, CREATOR, "K7Q");

        assertThat(team.getMembers()).singleElement().satisfies(member -> {
            assertThat(member.getPlayerId()).isEqualTo(CREATOR);
            assertThat(member.getRole()).isEqualTo(TeamRole.CAPTAIN);
            assertThat(member.getJoinedAt()).isEqualTo(team.getCreatedAt());
        });
        assertThat(team.captainIds()).containsExactly(CREATOR);
    }

    @Test
    void colourIsOptional() {
        Team team = new Team("FOOTBALL", "FC Boulot", null, CREATOR, "K7Q");

        assertThat(team.getColor()).isNull();
    }

    @Test
    void nameIsTrimmed() {
        Team team = new Team("FOOTBALL", "  FC Boulot ", null, CREATOR, "K7Q");

        assertThat(team.getName()).isEqualTo("FC Boulot");
    }

    @Test
    void nameIsRequired() {
        assertThatThrownBy(() -> new Team("FOOTBALL", "   ", null, CREATOR, "K7Q"))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("must not be blank");
        assertThatThrownBy(() -> new Team("FOOTBALL", null, null, CREATOR, "K7Q"))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void nameIsAtMostFiftyCharacters() {
        String fifty = "x".repeat(Team.NAME_MAX_LENGTH);

        assertThat(new Team("FOOTBALL", fifty, null, CREATOR, "K7Q").getName()).hasSize(50);
        assertThatThrownBy(() -> new Team("FOOTBALL", fifty + "x", null, CREATOR, "K7Q"))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("at most 50");
    }

    @Test
    void creatorIsRequired() {
        assertThatThrownBy(() -> new Team("FOOTBALL", "FC Boulot", null, null, "K7Q"))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("creator");
    }

    @Test
    void sportIsRequired() {
        assertThatThrownBy(() -> new Team(" ", "FC Boulot", null, CREATOR, "K7Q"))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void aMemberCanBeRemovedButNotACaptain() {
        UUID captain = UUID.randomUUID();
        UUID member = UUID.randomUUID();
        Team team = new Team("FOOTBALL", "FC Boulot", null, captain, "K7Q");
        team.addMember(member, java.time.Instant.now());

        assertThatThrownBy(() -> team.removeMember(captain)).isInstanceOf(IllegalArgumentException.class);
        assertThat(team.removeMember(member)).isTrue();
        assertThat(team.removeMember(member)).isFalse();
        assertThat(team.captainIds()).containsExactly(captain);
    }
}
