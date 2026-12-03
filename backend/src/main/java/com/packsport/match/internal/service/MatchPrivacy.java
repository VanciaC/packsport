package com.packsport.match.internal.service;

import com.packsport.match.internal.model.Match;
import com.packsport.match.internal.repository.MatchInvitationRepository;
import com.packsport.match.internal.repository.MatchRepository;
import com.packsport.player.PersonalDataSection;
import com.packsport.player.PlayerDeleting;
import com.packsport.sport.PeriodScore;
import com.packsport.sport.Score;
import com.packsport.sport.Side;
import jakarta.persistence.EntityManager;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * US-06 for matches. On deletion, the played matches keep the player, as "Joueur supprimé", with
 * their stats: the score and the cards of the others stay right. What is still to come goes:
 * their invitations, their place in upcoming matches, and the upcoming matches they created,
 * which no one could manage any more.
 */
@Component
@Transactional(readOnly = true)
class MatchPrivacy implements PersonalDataSection {

    private final MatchRepository matches;
    private final MatchInvitationRepository invitations;
    private final EntityManager entityManager;

    MatchPrivacy(MatchRepository matches, MatchInvitationRepository invitations, EntityManager entityManager) {
        this.matches = matches;
        this.invitations = invitations;
        this.entityManager = entityManager;
    }

    @EventListener
    @Transactional
    public void onPlayerDeleting(PlayerDeleting event) {
        UUID playerId = event.playerId();
        Instant now = Instant.now();
        entityManager.flush();
        update("delete from match_invitation where player_id = :player or invited_by = :player", playerId, now);
        // Their players, invitations and line-ups go with them (ON DELETE CASCADE).
        update("delete from match where created_by = :player and played_at > :now", playerId, now);
        update("update match set side_a_referent_id = null where side_a_referent_id = :player and played_at > :now",
                playerId, now);
        update("update match set side_b_referent_id = null where side_b_referent_id = :player and played_at > :now",
                playerId, now);
        update("""
                delete from match_player where player_id = :player
                and match_id in (select id from match where played_at > :now)""", playerId, now);
        // Matches already loaded would still show them: forget them.
        entityManager.clear();
    }

    private void update(String sql, UUID playerId, Instant now) {
        var query = entityManager.createNativeQuery(sql).setParameter("player", playerId);
        if (sql.contains(":now")) {
            query.setParameter("now", now);
        }
        query.executeUpdate();
    }

    @Override
    public String name() {
        return "matches";
    }

    @Override
    public int order() {
        return 20;
    }

    @Override
    public Object export(UUID playerId) {
        List<MatchData> played = matches.findPlayedOrCreatedBy(playerId).stream()
                .map(match -> MatchData.of(match, playerId))
                .toList();
        List<InvitationData> pending = invitations.findByPlayerIdOrderByCreatedAtDesc(playerId).stream()
                .map(invitation -> new InvitationData(invitation.getMatchId(), invitation.getSide(),
                        invitation.getCreatedAt()))
                .toList();
        return new MatchesData(played, pending);
    }

    record MatchesData(List<MatchData> matches, List<InvitationData> invitationsReceived) {
    }

    /**
     * @param side      the player's side, null for a match they only created
     * @param score     points of side A and side B per period; empty while not entered
     * @param myStats   the player's stats in it, e.g. {@code {"GOALS": 2}}
     */
    record MatchData(UUID id, String sportCode, Instant playedAt, String location, String sideAName,
            String sideBName, Side side, List<PeriodScore> score, Map<String, Integer> myStats,
            boolean createdByMe) {

        static MatchData of(Match match, UUID playerId) {
            return new MatchData(match.getId(), match.getSportCode(), match.getPlayedAt(), match.getLocation(),
                    match.sideName(Side.A), match.sideName(Side.B), match.sideOf(playerId).orElse(null),
                    match.score().map(Score::periods).orElse(List.of()),
                    match.statsByPlayer().getOrDefault(playerId, Map.of()),
                    playerId.equals(match.getCreatedBy()));
        }
    }

    record InvitationData(UUID matchId, Side side, Instant invitedAt) {
    }
}
