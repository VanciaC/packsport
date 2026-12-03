package com.packsport.rating.internal.service;

import com.packsport.player.PersonalDataSection;
import com.packsport.player.PlayerDeleting;
import com.packsport.player.PlayerDirectory;
import com.packsport.player.PlayerProfile;
import com.packsport.rating.internal.model.ManOfTheMatchVote;
import com.packsport.rating.internal.model.PlayerRating;
import com.packsport.rating.internal.model.SelfAssessment;
import com.packsport.rating.internal.repository.ManOfTheMatchVoteRepository;
import com.packsport.rating.internal.repository.PlayerRatingRepository;
import com.packsport.rating.internal.repository.SelfAssessmentRepository;
import com.packsport.sport.SportCatalog;
import jakarta.persistence.EntityManager;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Stream;

/**
 * US-06 for ratings. On deletion, what is about the player goes: the ratings, votes and "pas
 * assez vu" they received (their card), their self-assessments and card views. What they gave
 * stays, so the cards of the others do not change: the ratings, made anonymous (no signature
 * left), and their man-of-the-match votes. The export gives the cards as the app shows them,
 * never the ratings received one by one, which would unmask anonymous raters (RG-05).
 */
@Component
@Transactional(readOnly = true)
class RatingPrivacy implements PersonalDataSection {

    private final PlayerRatingRepository ratings;
    private final SelfAssessmentRepository assessments;
    private final ManOfTheMatchVoteRepository votes;
    private final PlayerCardService cards;
    private final PlayerDirectory players;
    private final SportCatalog sports;
    private final EntityManager entityManager;

    RatingPrivacy(PlayerRatingRepository ratings, SelfAssessmentRepository assessments,
            ManOfTheMatchVoteRepository votes, PlayerCardService cards, PlayerDirectory players, SportCatalog sports,
            EntityManager entityManager) {
        this.ratings = ratings;
        this.assessments = assessments;
        this.votes = votes;
        this.cards = cards;
        this.players = players;
        this.sports = sports;
        this.entityManager = entityManager;
    }

    @EventListener
    @Transactional
    public void onPlayerDeleting(PlayerDeleting event) {
        UUID playerId = event.playerId();
        entityManager.flush();
        // Their values go with them (ON DELETE CASCADE).
        update("delete from player_rating where rated_id = :player", playerId);
        update("update player_rating set signed = false where rater_id = :player", playerId);
        update("delete from man_of_the_match_vote where voted_id = :player", playerId);
        update("delete from rating_skip where skipped_id = :player", playerId);
        update("delete from self_assessment where player_id = :player", playerId);
        update("delete from card_view where player_id = :player", playerId);
        // Ratings already loaded would still be there: forget them.
        entityManager.clear();
    }

    private void update(String sql, UUID playerId) {
        entityManager.createNativeQuery(sql).setParameter("player", playerId).executeUpdate();
    }

    @Override
    public String name() {
        return "ratings";
    }

    @Override
    public int order() {
        return 30;
    }

    @Override
    public Object export(UUID playerId) {
        List<PlayerRating> given = ratings.findByRaterIdOrderByCreatedAt(playerId);
        List<ManOfTheMatchVote> voted = votes.findByVoterId(playerId);
        Map<UUID, PlayerProfile> others = players.findProfiles(Stream.concat(
                given.stream().map(PlayerRating::getRatedId),
                voted.stream().map(ManOfTheMatchVote::getVotedId)).toList());
        return new RatingsData(
                sports.findAllActive().stream()
                        .flatMap(sport -> cards.card(playerId, sport.code()).stream())
                        .filter(card -> card.ratedBy() > 0)
                        .map(CardData::of)
                        .toList(),
                given.stream()
                        .map(rating -> new GivenRatingData(rating.getMatchId(), nameOf(others, rating.getRatedId()),
                                rating.getScores(), rating.isSigned(), rating.getUpdatedAt()))
                        .toList(),
                voted.stream()
                        .map(vote -> new VoteData(vote.getMatchId(), nameOf(others, vote.getVotedId())))
                        .toList(),
                assessments.findByPlayerIdOrderByCreatedAt(playerId).stream()
                        .map(SelfAssessmentData::of)
                        .toList());
    }

    private static String nameOf(Map<UUID, PlayerProfile> profiles, UUID playerId) {
        return Optional.ofNullable(profiles.get(playerId)).map(PlayerProfile::handle).orElse(null);
    }

    record RatingsData(List<CardData> cards, List<GivenRatingData> ratingsGiven, List<VoteData> manOfTheMatchVotes,
            List<SelfAssessmentData> selfAssessments) {
    }

    /**
     * The card of one sport, every match: the values the app shows, out of 10.
     *
     * @param categories category code to value; null where under three raters (RG-09)
     * @param signedRatings the ratings whose author signed them (US-58), by author
     */
    record CardData(String sportCode, int ratedBy, Double overall, Map<String, Double> categories,
            Double fairPlay, Map<String, Map<String, Double>> signedRatings) {

        static CardData of(PlayerCard card) {
            Map<String, Double> categories = new LinkedHashMap<>();
            card.categories().forEach(line -> categories.put(line.code(),
                    line.value().isPresent() ? line.value().getAsDouble() : null));
            Map<String, Map<String, Double>> signed = new LinkedHashMap<>();
            card.signedRatings().forEach(rating -> signed.put(rating.rater().handle(), rating.scores()));
            return new CardData(card.sportCode(), card.ratedBy(),
                    card.overall().isPresent() ? card.overall().getAsDouble() : null, categories,
                    card.fairPlay() != null && card.fairPlay().value().isPresent()
                            ? card.fairPlay().value().getAsDouble() : null,
                    signed);
        }
    }

    record GivenRatingData(UUID matchId, String ratedPlayer, Map<String, Double> scores, boolean signed,
            Instant at) {
    }

    record VoteData(UUID matchId, String votedFor) {
    }

    record SelfAssessmentData(String sportCode, Map<String, Double> scores, String comment, Instant at) {

        static SelfAssessmentData of(SelfAssessment assessment) {
            return new SelfAssessmentData(assessment.getSportCode(), assessment.getScores(),
                    assessment.getComment(), assessment.getCreatedAt());
        }
    }
}
