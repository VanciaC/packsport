package com.packsport.notification.internal.service;

import com.packsport.friend.FriendNotice;
import com.packsport.match.MatchNotice;
import com.packsport.notification.internal.model.PushCategory;
import com.packsport.player.Sex;
import com.packsport.team.TeamNotice;

import java.util.Arrays;
import java.util.Collection;
import java.util.UUID;
import java.util.function.Function;

/**
 * What each notice of the other modules shows as a push (#382): its category, so the player's
 * choices apply, and its text, the one of the matching "Du nouveau !" row, opening the same place
 * ({@link NewsTargets}, #393). Its tag is the thing it is about: a push replaces an older one about
 * the same thing only, so none loses its link. Without Spring or a database: the listener gives the
 * names and sexes it needs.
 */
public final class NoticeMessages {

    /** What a push needs to know about a player. */
    public record Person(String name, Sex sex) {
    }

    /** A push for one category. */
    public record Push(PushCategory category, PushMessage message) {
    }

    private NoticeMessages() {
    }

    /**
     * @param recipient who receives it, for "Invitée"
     * @param people    the other players the text names
     */
    public static Push of(MatchNotice notice, Person recipient, Function<UUID, Person> people) {
        UUID matchId = notice.matchId();
        return switch (notice) {
            case MatchNotice.Invited invited -> new Push(PushCategory.MATCHES, new PushMessage(
                    agree(recipient.sex(), "Invité à un match", "Invitée à un match"),
                    people.apply(invited.inviterId()).name() + " t’invite à un match",
                    NewsTargets.matchInvitation(matchId), "match-invitation:" + matchId));
            case MatchNotice.Added added -> new Push(PushCategory.MATCHES, new PushMessage(
                    agree(recipient.sex(), "Inscrit à un match !", "Inscrite à un match !"),
                    people.apply(added.addedBy()).name() + (added.played()
                            ? " a enregistré un match où tu as joué"
                            : agree(recipient.sex(), " t’a inscrit à un match à venir", " t’a inscrite à un match à venir")),
                    NewsTargets.match(matchId), "added:" + matchId));
            case MatchNotice.OpponentDeclared declared -> new Push(PushCategory.MATCHES, new PushMessage(
                    "Un match à confirmer",
                    declared.teamName() + " a été déclarée adversaire : qui a joué ?",
                    NewsTargets.opponentRequest(matchId), "opponent-request:" + matchId));
            case MatchNotice.ScoreToConfirm ignored -> new Push(PushCategory.MATCHES, new PushMessage(
                    "Un score à confirmer",
                    "Score correct, ou conteste-le au nom de ton équipe",
                    NewsTargets.score(matchId), "score:" + matchId));
            case MatchNotice.ScoreContested ignored -> new Push(PushCategory.MATCHES, new PushMessage(
                    "Un score contesté",
                    "Accepte ou propose le tien : sans accord, le match est supprimé",
                    NewsTargets.score(matchId), "score:" + matchId));
            case MatchNotice.StatsAsked ignored -> new Push(PushCategory.MATCHES, new PushMessage(
                    "T’en as mis combien ?",
                    "Ton équipe te demande tes buts et passes décisives",
                    NewsTargets.myStats(matchId), "stats-asked:" + matchId));
            case MatchNotice.StatsDeclared declared -> new Push(PushCategory.MATCHES, new PushMessage(
                    "Des stats à valider",
                    people.apply(declared.playerId()).name() + " a déclaré ses stats : accepte-les ou corrige-les",
                    NewsTargets.declaration(matchId, declared.playerId()),
                    "declaration:" + matchId + ":" + declared.playerId()));
            case MatchNotice.StatsCorrected ignored -> new Push(PushCategory.CARD_AND_BADGES, new PushMessage(
                    "Tes stats ont été corrigées",
                    "Ton équipe les a ajustées à la feuille du match",
                    NewsTargets.myStats(matchId), "stats-corrected:" + matchId));
        };
    }

    public static Push of(TeamNotice notice, Person recipient) {
        return switch (notice) {
            case TeamNotice.Invited invited -> new Push(PushCategory.FRIENDS_AND_TEAMS, new PushMessage(
                    agree(recipient.sex(), "Invité dans une équipe", "Invitée dans une équipe"),
                    invited.teamName() + " t’invite à la rejoindre",
                    NewsTargets.teamInvitation(invited.teamId()), "team-invitation:" + invited.teamId()));
            case TeamNotice.Challenged challenged -> new Push(PushCategory.MATCHES, new PushMessage(
                    "Une équipe te défie",
                    challenged.challengerName() + " défie " + challenged.opponentName(),
                    NewsTargets.challenge(challenged.challengeId()), "challenge:" + challenged.challengeId()));
        };
    }

    /** @param other the player who asked, or who accepted */
    public static Push of(FriendNotice notice, Person recipient, Person other) {
        return switch (notice) {
            case FriendNotice.Requested requested -> new Push(PushCategory.FRIENDS_AND_TEAMS, new PushMessage(
                    agree(other.sex(), "Demande d’ami", "Demande d’amie"),
                    other.name() + " veut " + agree(other.sex(), "devenir ton ami", "devenir ton amie"),
                    NewsTargets.friendRequest(requested.requesterId()),
                    "friend-request:" + requested.requesterId()));
            case FriendNotice.Accepted ignored -> new Push(PushCategory.FRIENDS_AND_TEAMS, new PushMessage(
                    other.name() + " a accepté ta demande",
                    agreeAll(Arrays.asList(recipient.sex(), other.sex()),
                            "Vous êtes maintenant amis", "Vous êtes maintenant amies"),
                    NewsTargets.friends(), "friends-accepted"));
        };
    }

    /** As {@code agree} in the app: feminine for a woman, masculine otherwise (or not said). */
    static String agree(Sex sex, String masculine, String feminine) {
        return sex == Sex.WOMAN ? feminine : masculine;
    }

    /** As {@code agreeAll} in the app: a group is feminine only when all are women; null is not said. */
    static String agreeAll(Collection<Sex> sexes, String masculine, String feminine) {
        return !sexes.isEmpty() && sexes.stream().allMatch(sex -> sex == Sex.WOMAN) ? feminine : masculine;
    }
}
