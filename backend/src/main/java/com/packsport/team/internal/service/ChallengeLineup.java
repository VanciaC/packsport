package com.packsport.team.internal.service;

import com.packsport.match.MatchScheduler;
import com.packsport.team.internal.model.Team;
import com.packsport.team.internal.model.TeamMember;
import com.packsport.team.internal.model.TeamRole;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

/**
 * One side of an accepted challenge (US-53), from its team: who plays and under which name. Pure
 * logic, unit tested; the service only gives it the teams.
 */
final class ChallengeLineup {

    private ChallengeLineup() {
    }

    /**
     * The team's members who play, guests included: the one who manages the side first, then the
     * captains, then the others in the order they joined. Members already on the other side are
     * left out (nobody plays on both sides), and the side stops at {@code max}, substitutes
     * included: the others are added until kickoff, like anyone who turns up.
     *
     * @param manager the member who sent or accepted the challenge; first if still in the team
     */
    static List<UUID> players(Team team, UUID manager, Set<UUID> otherSide, int max) {
        List<UUID> players = new ArrayList<>();
        if (team.isMember(manager) && !otherSide.contains(manager)) {
            players.add(manager);
        }
        team.getMembers().stream()
                .sorted(Comparator.comparing((TeamMember member) -> member.getRole() != TeamRole.CAPTAIN))
                .map(TeamMember::getPlayerId)
                .filter(id -> !id.equals(manager) && !otherSide.contains(id))
                .forEach(players::add);
        return List.copyOf(players.subList(0, Math.min(max, players.size())));
    }

    /**
     * The two sides' names: each team's name, cut to the match's limit. Two teams may share a name
     * (their tags differ), a match's sides may not: they then show their full handles.
     *
     * @return side A's name, then side B's
     */
    static List<String> names(Team challenger, Team challenged) {
        String a = cut(challenger.getName());
        String b = cut(challenged.getName());
        if (a.toLowerCase(Locale.ROOT).equals(b.toLowerCase(Locale.ROOT))) {
            return List.of(withTag(challenger), withTag(challenged));
        }
        return List.of(a, b);
    }

    private static String cut(String name) {
        return name.length() <= MatchScheduler.SIDE_NAME_MAX_LENGTH
                ? name
                : name.substring(0, MatchScheduler.SIDE_NAME_MAX_LENGTH).strip();
    }

    private static String withTag(Team team) {
        String suffix = "#" + team.getTag();
        String name = team.getName();
        int room = MatchScheduler.SIDE_NAME_MAX_LENGTH - suffix.length();
        return (name.length() <= room ? name : name.substring(0, room).strip()) + suffix;
    }
}
