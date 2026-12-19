package com.packsport.notification.internal.service;

import com.packsport.friend.FriendNotice;
import com.packsport.match.MatchNotice;
import com.packsport.notification.internal.model.PushCategory;
import com.packsport.notification.internal.service.NoticeMessages.Person;
import com.packsport.notification.internal.service.NoticeMessages.Push;
import com.packsport.player.Sex;
import com.packsport.team.TeamNotice;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

/** Which notice gives which push (#382): its category, its words, the page it opens. */
class NoticeMessagesTest {

    private static final UUID MATCH = UUID.fromString("00000000-0000-0000-0000-00000000000a");
    private static final UUID LEA = UUID.randomUUID();
    private static final UUID HUGO = UUID.randomUUID();
    private static final Person ME = new Person("Sami", Sex.MAN);
    private static final Person HER = new Person("Léa", Sex.WOMAN);

    private static Push match(MatchNotice notice, Person recipient) {
        return NoticeMessages.of(notice, recipient, id -> id.equals(LEA) ? HER : new Person("Hugo", Sex.MAN));
    }

    @Test
    void aMatchInvitationNamesTheInviterAndAgreesWithTheRecipient() {
        Push push = match(new MatchNotice.Invited(MATCH, LEA, HUGO), HER);

        assertThat(push.category()).isEqualTo(PushCategory.MATCHES);
        assertThat(push.message().title()).isEqualTo("Invitée à un match");
        assertThat(push.message().body()).isEqualTo("Léa t’invite à un match");
        assertThat(push.message().url()).isEqualTo("/matches?focus=match-invitation-" + MATCH);
        assertThat(push.message().tag()).as("one per match: none replaces another").isEqualTo("match-invitation:" + MATCH);
        assertThat(match(new MatchNotice.Invited(MATCH, LEA, HUGO), ME).message().title())
                .isEqualTo("Invité à un match");
        assertThat(match(new MatchNotice.Invited(MATCH, LEA, HUGO), new Person("X", null)).message().title())
                .as("not said: masculine, as in the app").isEqualTo("Invité à un match");
    }

    @Test
    void beingPutInAMatchSaysWhoDidItAndOpensTheMatch() {
        Push recorded = match(new MatchNotice.Added(MATCH, LEA, true, List.of(HUGO)), HER);
        assertThat(recorded.category()).isEqualTo(PushCategory.MATCHES);
        assertThat(recorded.message().title()).isEqualTo("Inscrite à un match !");
        assertThat(recorded.message().body()).isEqualTo("Léa a enregistré un match où tu as joué");
        assertThat(recorded.message().url()).isEqualTo("/match?id=" + MATCH);

        Push upcoming = match(new MatchNotice.Added(MATCH, LEA, false, List.of(HUGO)), ME);
        assertThat(upcoming.message().title()).isEqualTo("Inscrit à un match !");
        assertThat(upcoming.message().body()).isEqualTo("Léa t’a inscrit à un match à venir");
        assertThat(match(new MatchNotice.Added(MATCH, LEA, false, List.of(HUGO)), HER).message().body())
                .isEqualTo("Léa t’a inscrite à un match à venir");
    }

    @Test
    void theMatchFollowUpsOpenTheExactPlace() {
        assertThat(match(new MatchNotice.OpponentDeclared(MATCH, "FC Boulot", List.of(HUGO)), ME).message())
                .extracting(PushMessage::title, PushMessage::body, PushMessage::url)
                .containsExactly("Un match à confirmer", "FC Boulot a été déclarée adversaire : qui a joué ?",
                        "/matches?focus=opponent-request-" + MATCH);
        assertThat(match(new MatchNotice.ScoreToConfirm(MATCH, List.of(HUGO)), ME).message())
                .extracting(PushMessage::url, PushMessage::tag)
                .containsExactly("/match?id=" + MATCH + "&focus=score", "score:" + MATCH);
        assertThat(match(new MatchNotice.ScoreContested(MATCH, List.of(HUGO)), ME).message())
                .as("replaces the score to confirm of the same match")
                .extracting(PushMessage::url, PushMessage::tag)
                .containsExactly("/match?id=" + MATCH + "&focus=score", "score:" + MATCH);
        Push declared = match(new MatchNotice.StatsDeclared(MATCH, LEA, List.of(HUGO)), ME);
        assertThat(declared.message().body()).startsWith("Léa a déclaré ses stats");
        assertThat(declared.message().url()).isEqualTo("/match?id=" + MATCH + "&focus=declaration-" + LEA);
        assertThat(declared.message().tag()).isEqualTo("declaration:" + MATCH + ":" + LEA);
        assertThat(declared.category()).isEqualTo(PushCategory.MATCHES);
    }

    @Test
    void askedAndCorrectedStatsOpenTheMatchAtMyStats() {
        Push asked = match(new MatchNotice.StatsAsked(MATCH, HUGO), ME);
        Push corrected = match(new MatchNotice.StatsCorrected(MATCH, HUGO), ME);

        assertThat(asked.category()).isEqualTo(PushCategory.MATCHES);
        assertThat(asked.message().url()).isEqualTo("/match?id=" + MATCH + "&focus=my-stats");
        assertThat(corrected.category()).as("as the issue sorts it").isEqualTo(PushCategory.CARD_AND_BADGES);
        assertThat(corrected.message().title()).isEqualTo("Tes stats ont été corrigées");
        assertThat(corrected.message().url()).isEqualTo(asked.message().url());
    }

    @Test
    void teamInvitationsAndChallenges() {
        UUID team = UUID.randomUUID();
        UUID challenge = UUID.randomUUID();
        Push invited = NoticeMessages.of(new TeamNotice.Invited(team, "Les Bleus", HUGO), HER);
        Push challenged = NoticeMessages.of(
                new TeamNotice.Challenged(challenge, "FC Boulot", "Les Bleus", List.of(HUGO)), ME);

        assertThat(invited.category()).isEqualTo(PushCategory.FRIENDS_AND_TEAMS);
        assertThat(invited.message().title()).isEqualTo("Invitée dans une équipe");
        assertThat(invited.message().body()).isEqualTo("Les Bleus t’invite à la rejoindre");
        assertThat(invited.message().url()).isEqualTo("/teams?focus=team-invitation-" + team);
        assertThat(challenged.category()).as("a challenge leads to a match").isEqualTo(PushCategory.MATCHES);
        assertThat(challenged.message().body()).isEqualTo("FC Boulot défie Les Bleus");
        assertThat(challenged.message().url()).isEqualTo("/matches?focus=challenge-" + challenge);
    }

    @Test
    void friendRequestsAgreeWithWhoAskedAndAnAcceptedOneWithBoth() {
        Push request = NoticeMessages.of(new FriendNotice.Requested(LEA, HUGO), ME, HER);

        assertThat(request.category()).isEqualTo(PushCategory.FRIENDS_AND_TEAMS);
        assertThat(request.message().title()).isEqualTo("Demande d’amie");
        assertThat(request.message().body()).isEqualTo("Léa veut devenir ton amie");
        assertThat(request.message().url()).isEqualTo("/friends?focus=friend-request-" + LEA);
        assertThat(request.message().tag()).isEqualTo("friend-request:" + LEA);

        FriendNotice accepted = new FriendNotice.Accepted(LEA, HUGO);
        assertThat(NoticeMessages.of(accepted, ME, HER).message())
                .extracting(PushMessage::title, PushMessage::body, PushMessage::url)
                .containsExactly("Léa a accepté ta demande", "Vous êtes maintenant amis", "/friends");
        assertThat(NoticeMessages.of(accepted, new Person("Inès", Sex.WOMAN), HER).message().body())
                .isEqualTo("Vous êtes maintenant amies");
        assertThat(NoticeMessages.of(accepted, new Person("Inès", null), HER).message().body())
                .as("feminine only when all are women").isEqualTo("Vous êtes maintenant amis");
    }

    @Test
    void aPushReplacesAnOlderOneAboutTheSameThingOnly() {
        // #393: each opens its own place, so two invitations stay two pushes.
        assertThat(match(new MatchNotice.Invited(MATCH, LEA, HUGO), ME).message().tag())
                .isEqualTo(match(new MatchNotice.Invited(MATCH, HUGO, HUGO), ME).message().tag())
                .isNotEqualTo(match(new MatchNotice.Invited(UUID.randomUUID(), LEA, HUGO), ME).message().tag());
        assertThat(match(new MatchNotice.StatsAsked(MATCH, HUGO), ME).message().tag())
                .as("one per match").isNotEqualTo(match(new MatchNotice.StatsAsked(UUID.randomUUID(), HUGO), ME)
                        .message().tag());
    }
}
