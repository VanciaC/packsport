package com.packsport.team.internal.model;

import com.packsport.match.MatchScheduler;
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
        assertThat(team.captainId()).isEqualTo(CREATOR);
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
    void nameIsAtMostThirtyCharactersLikeAMatchSide() {
        String thirty = "x".repeat(30);

        assertThat(Team.NAME_MAX_LENGTH).isEqualTo(MatchScheduler.SIDE_NAME_MAX_LENGTH);
        assertThat(new Team("FOOTBALL", thirty, null, CREATOR, "K7Q").getName()).hasSize(30);
        assertThatThrownBy(() -> new Team("FOOTBALL", thirty + "x", null, CREATOR, "K7Q"))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("at most 30");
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
        assertThat(team.captainId()).isEqualTo(captain);
    }

    @Test
    void aMemberLeavesButTheCaptainHandsTheArmbandOverFirst() {
        UUID captain = UUID.randomUUID();
        UUID member = UUID.randomUUID();
        Team team = new Team("FOOTBALL", "FC Boulot", null, captain, "K7Q");
        team.addMember(member, java.time.Instant.now());

        assertThatThrownBy(() -> team.leave(captain)).isInstanceOf(CaptainMustHandOverException.class);
        assertThat(team.leave(member)).isTrue();
        assertThat(team.leave(member)).isFalse();
    }

    @Test
    void theCaptainHandsTheArmbandOverAndStaysAsAManager() {
        UUID captain = UUID.randomUUID();
        UUID member = UUID.randomUUID();
        Team team = new Team("FOOTBALL", "FC Boulot", null, captain, "K7Q");
        team.addMember(member, java.time.Instant.now());

        assertThat(team.handOver(member)).isTrue();

        assertThat(team.captainId()).isEqualTo(member);
        assertThat(team.roleOf(captain)).contains(TeamRole.MANAGER);
        assertThat(team.leave(captain)).isTrue();
        assertThat(team.handOver(UUID.randomUUID())).isFalse();
        assertThatThrownBy(() -> team.handOver(member)).isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void theCaptainNamesAndDemotesManagersWhoManageTheTeam() {
        UUID captain = UUID.randomUUID();
        UUID member = UUID.randomUUID();
        Team team = new Team("FOOTBALL", "FC Boulot", null, captain, "K7Q");
        team.addMember(member, java.time.Instant.now());
        assertThat(team.isManagedBy(member)).isFalse();

        assertThat(team.changeRole(member, TeamRole.MANAGER)).isTrue();
        assertThat(team.isManagedBy(member)).isTrue();
        assertThat(team.isCaptain(member)).isFalse();

        assertThat(team.changeRole(member, TeamRole.MEMBER)).isTrue();
        assertThat(team.isManagedBy(member)).isFalse();
        assertThat(team.changeRole(UUID.randomUUID(), TeamRole.MANAGER)).isFalse();
    }

    @Test
    void thereIsOneCaptainOnlyHandedOverNeverNamed() {
        UUID captain = UUID.randomUUID();
        UUID member = UUID.randomUUID();
        Team team = new Team("FOOTBALL", "FC Boulot", null, captain, "K7Q");
        team.addMember(member, java.time.Instant.now());

        assertThatThrownBy(() -> team.changeRole(member, TeamRole.CAPTAIN))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> team.changeRole(captain, TeamRole.MEMBER))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> team.removeMember(captain)).isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void aNewRoleKeepsTheJoinDate() {
        UUID captain = UUID.randomUUID();
        UUID member = UUID.randomUUID();
        java.time.Instant joined = java.time.Instant.parse("2026-11-01T10:00:00Z");
        Team team = new Team("FOOTBALL", "FC Boulot", null, captain, "K7Q");
        team.addMember(member, joined);

        team.changeRole(member, TeamRole.MANAGER);

        assertThat(team.getMembers()).filteredOn(m -> m.getPlayerId().equals(member))
                .singleElement()
                .satisfies(m -> assertThat(m.getJoinedAt()).isEqualTo(joined));
    }

    @Test
    void aRenamedTeamKeepsItsTag() {
        Team team = new Team("FOOTBALL", "FC Boulot", null, CREATOR, "K7Q");

        team.rename("  Les Collègues ");

        assertThat(team.handle()).isEqualTo("Les Collègues#K7Q");
        assertThatThrownBy(() -> team.rename(" ")).isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void aNewCrestGivesBackThePreviousOne() {
        Team team = new Team("FOOTBALL", "FC Boulot", null, CREATOR, "K7Q");
        UUID first = UUID.randomUUID();
        UUID second = UUID.randomUUID();

        assertThat(team.changeCrest(first)).isNull();
        assertThat(team.changeCrest(second)).isEqualTo(first);
        assertThat(team.changeCrest(null)).isEqualTo(second);
        assertThat(team.getCrestImageId()).isNull();
    }
}
