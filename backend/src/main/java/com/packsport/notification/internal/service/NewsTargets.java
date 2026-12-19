package com.packsport.notification.internal.service;

import java.util.List;
import java.util.UUID;

/**
 * Where a push opens the app (#393): the page, and the exact place on it ({@code focus}). The same
 * URLs as the rows of "Du nouveau !" ({@code shared/links.ts} in the app); both sides test the same
 * strings, so a push and its row never part ways.
 */
public final class NewsTargets {

    private NewsTargets() {
    }

    /** The match page, at its top. */
    public static String match(UUID matchId) {
        return "/match?id=" + matchId;
    }

    /** The scoreboard, where the score is confirmed or contested. */
    public static String score(UUID matchId) {
        return match(matchId) + "&focus=score";
    }

    /** The player's declared stats, to accept or correct. */
    public static String declaration(UUID matchId, UUID playerId) {
        return match(matchId) + "&focus=declaration-" + playerId;
    }

    /** My own stats, asked by my side's manager or corrected by them. */
    public static String myStats(UUID matchId) {
        return match(matchId) + "&focus=my-stats";
    }

    /** "Noter" at that match when there is one, else the list of matches to rate. */
    public static String rate(List<UUID> matchIds) {
        return matchIds.size() == 1 ? "/rate?match=" + matchIds.getFirst() : "/rate";
    }

    public static String card() {
        return "/card";
    }

    /** The badges' ceremony shows the new ones as the page opens. */
    public static String badges() {
        return "/card?section=badges";
    }

    /** The editor opens on the category of the newest reward by itself. */
    public static String rewards() {
        return "/card-look";
    }

    public static String matchInvitation(UUID matchId) {
        return "/matches?focus=match-invitation-" + matchId;
    }

    public static String opponentRequest(UUID matchId) {
        return "/matches?focus=opponent-request-" + matchId;
    }

    public static String challenge(UUID challengeId) {
        return "/matches?focus=challenge-" + challengeId;
    }

    public static String teamInvitation(UUID teamId) {
        return "/teams?focus=team-invitation-" + teamId;
    }

    public static String friendRequest(UUID playerId) {
        return "/friends?focus=friend-request-" + playerId;
    }

    public static String friends() {
        return "/friends";
    }
}
