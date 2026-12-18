package com.packsport.match.internal.service;

import com.packsport.friend.FriendDirectory;
import com.packsport.match.internal.model.Match;
import com.packsport.match.internal.repository.MatchRepository;
import com.packsport.player.PlayerDirectory;
import com.packsport.player.PlayerProfile;
import com.packsport.sport.Side;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

/**
 * #358: the players met in matches, to suggest as friends: the people one wants to add are the
 * ones played with or against. In the match module, which knows who played; it already asks the
 * friend module who is a friend.
 */
@Service
@Transactional(readOnly = true)
public class PlayersMetService {

    /** Enough to fill the panel without turning it into a list of everyone. */
    public static final int MAX_SUGGESTIONS = 10;

    private final MatchRepository matches;
    private final FriendDirectory friends;
    private final PlayerDirectory players;

    PlayersMetService(MatchRepository matches, FriendDirectory friends, PlayerDirectory players) {
        this.matches = matches;
        this.friends = friends;
        this.players = players;
    }

    /**
     * A player met, with how often.
     *
     * @param together matches played on the same side
     * @param against  matches played on the other side
     * @param lastMet  when they last played in the same match
     */
    public record PlayerMet(PlayerProfile profile, int together, int against, Instant lastMet) {

        int matches() {
            return together + against;
        }
    }

    /**
     * The players with an account the player met in a match already played, not friends yet and
     * no request pending either way: the most matches in common first, the latest met on a tie.
     * Guests, deleted players and the player themselves are left out.
     */
    public List<PlayerMet> suggestions(UUID playerId) {
        Instant now = Instant.now();
        Map<UUID, int[]> counts = new HashMap<>();
        Map<UUID, Instant> lastMet = new HashMap<>();
        for (Match match : matches.findPlayedOrCreatedBy(playerId)) {
            if (match.isUpcoming(now)) {
                continue;
            }
            Side mine = match.sideOf(playerId).orElse(null);
            if (mine == null) {
                continue;
            }
            for (Side side : Side.values()) {
                for (UUID other : match.playerIds(side)) {
                    if (other.equals(playerId)) {
                        continue;
                    }
                    counts.computeIfAbsent(other, id -> new int[2])[side == mine ? 0 : 1]++;
                    lastMet.merge(other, match.getPlayedAt(), (a, b) -> a.isAfter(b) ? a : b);
                }
            }
        }
        Set<UUID> linked = friends.linkedIds(playerId);
        counts.keySet().removeAll(linked);
        Map<UUID, PlayerProfile> profiles = players.findProfiles(List.copyOf(counts.keySet()));
        return counts.entrySet().stream()
                .filter(entry -> profiles.containsKey(entry.getKey()))
                .filter(entry -> !profiles.get(entry.getKey()).guest() && !profiles.get(entry.getKey()).deleted())
                .map(entry -> new PlayerMet(profiles.get(entry.getKey()), entry.getValue()[0], entry.getValue()[1],
                        lastMet.get(entry.getKey())))
                .sorted(Comparator.comparingInt(PlayerMet::matches).reversed()
                        .thenComparing(PlayerMet::lastMet, Comparator.reverseOrder()))
                .limit(MAX_SUGGESTIONS)
                .toList();
    }
}
