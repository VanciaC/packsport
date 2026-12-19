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
 * choices apply, and its text, the one of the matching "Du nouveau !" row, opening the same page.
 * Without Spring or a database: the listener gives the names and sexes it needs.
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
        String match = "/match?id=" + notice.matchId() + "&focus=my-stats";
        return switch (notice) {
            case MatchNotice.Invited invited -> new Push(PushCategory.MATCHES, new PushMessage(
                    agree(recipient.sex(), "Invité à un match", "Invitée à un match"),
                    people.apply(invited.inviterId()).name() + " t’invite à un match",
                    "/matches?focus=match-invitations", "match-invitations"));
            case MatchNotice.Added added -> new Push(PushCategory.MATCHES, new PushMessage(
                    agree(recipient.sex(), "Inscrit à un match !", "Inscrite à un match !"),
                    people.apply(added.addedBy()).name() + (added.played()
                            ? " a enregistré un match où tu as joué"
                            : agree(recipient.sex(), " t’a inscrit à un match à venir", " t’a inscrite à un match à venir")),
                    "/match?id=" + notice.matchId(), "added:" + notice.matchId()));
            case MatchNotice.OpponentDeclared declared -> new Push(PushCategory.MATCHES, new PushMessage(
                    "Un match à confirmer",
                    declared.teamName() + " a été déclarée adversaire : qui a joué ?",
                    "/matches?focus=opponent-requests", "opponent-requests"));
            case MatchNotice.ScoreToConfirm ignored -> new Push(PushCategory.MATCHES, new PushMessage(
                    "Un score à confirmer",
                    "Score correct, ou conteste-le au nom de ton équipe",
                    "/matches?focus=follow-ups", "scores-to-confirm"));
            case MatchNotice.ScoreContested ignored -> new Push(PushCategory.MATCHES, new PushMessage(
                    "Un score contesté",
                    "Accepte ou propose le tien : sans accord, le match est supprimé",
                    "/matches?focus=score-contests", "score-contests"));
            case MatchNotice.StatsAsked ignored -> new Push(PushCategory.MATCHES, new PushMessage(
                    "T’en as mis combien ?",
                    "Ton équipe te demande tes buts et passes décisives",
                    match, "stats-asked:" + notice.matchId()));
            case MatchNotice.StatsDeclared declared -> new Push(PushCategory.MATCHES, new PushMessage(
                    "Des stats à valider",
                    people.apply(declared.playerId()).name() + " a déclaré ses stats : accepte-les ou corrige-les",
                    "/matches?focus=follow-ups", "declarations"));
            case MatchNotice.StatsCorrected ignored -> new Push(PushCategory.CARD_AND_BADGES, new PushMessage(
                    "Tes stats ont été corrigées",
                    "Ton équipe les a ajustées à la feuille du match",
                    match, "stats-corrected:" + notice.matchId()));
        };
    }

    public static Push of(TeamNotice notice, Person recipient) {
        return switch (notice) {
            case TeamNotice.Invited invited -> new Push(PushCategory.FRIENDS_AND_TEAMS, new PushMessage(
                    agree(recipient.sex(), "Invité dans une équipe", "Invitée dans une équipe"),
                    invited.teamName() + " t’invite à la rejoindre",
                    "/teams?focus=team-invitations", "team-invitations"));
            case TeamNotice.Challenged challenged -> new Push(PushCategory.MATCHES, new PushMessage(
                    "Une équipe te défie",
                    challenged.challengerName() + " défie " + challenged.opponentName(),
                    "/matches?focus=challenges", "challenges"));
        };
    }

    /** @param other the player who asked, or who accepted */
    public static Push of(FriendNotice notice, Person recipient, Person other) {
        return switch (notice) {
            case FriendNotice.Requested ignored -> new Push(PushCategory.FRIENDS_AND_TEAMS, new PushMessage(
                    agree(other.sex(), "Demande d’ami", "Demande d’amie"),
                    other.name() + " veut " + agree(other.sex(), "devenir ton ami", "devenir ton amie"),
                    "/friends?focus=friend-requests", "friend-requests"));
            case FriendNotice.Accepted ignored -> new Push(PushCategory.FRIENDS_AND_TEAMS, new PushMessage(
                    other.name() + " a accepté ta demande",
                    agreeAll(Arrays.asList(recipient.sex(), other.sex()),
                            "Vous êtes maintenant amis", "Vous êtes maintenant amies"),
                    "/friends", "friends-accepted"));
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
