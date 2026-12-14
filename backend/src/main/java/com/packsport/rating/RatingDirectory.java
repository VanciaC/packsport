package com.packsport.rating;

import com.packsport.rating.internal.model.CardPeriod;
import com.packsport.rating.internal.model.PlayerRating;
import com.packsport.rating.internal.model.SelfAssessment;
import com.packsport.rating.internal.repository.PlayerRatingRepository;
import com.packsport.rating.internal.repository.SelfAssessmentRepository;
import com.packsport.rating.internal.service.CardHistory;
import com.packsport.rating.internal.service.PlayerCard;
import com.packsport.rating.internal.service.PlayerCardService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.OptionalDouble;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Public entry point of the rating module for the badges (#56): {@link RatingFacts} instead of the
 * ratings themselves, so no anonymous rating gives its rater away (RG-05).
 */
@Service
@Transactional(readOnly = true)
public class RatingDirectory {

    private final PlayerCardService cards;
    private final PlayerRatingRepository ratings;
    private final SelfAssessmentRepository assessments;

    public RatingDirectory(PlayerCardService cards, PlayerRatingRepository ratings,
            SelfAssessmentRepository assessments) {
        this.cards = cards;
        this.ratings = ratings;
        this.assessments = assessments;
    }

    /** What the ratings say about the player in an active sport; nothing for an unknown player. */
    public RatingFacts factsOf(UUID playerId, String sportCode, Instant now) {
        PlayerCard card = cards.card(playerId, sportCode).orElse(null);
        if (card == null) {
            return RatingFacts.none();
        }
        Map<UUID, RatingFacts.MatchRating> byMatch = new HashMap<>();
        cards.history(playerId, sportCode, CardPeriod.ALL_TIME, now).ifPresent(history -> {
            for (CardHistory.Entry entry : history.matches()) {
                Map<String, OptionalDouble> categories = new HashMap<>();
                entry.categories().forEach(category -> categories.put(category.code(), category.value()));
                byMatch.put(entry.matchId(), new RatingFacts.MatchRating(entry.overall(), categories));
            }
        });
        Set<UUID> ratedMatchIds = ratings.findByRaterIdOrderByCreatedAt(playerId).stream()
                .filter(rating -> rating.getSportCode().equals(card.sportCode()))
                .map(PlayerRating::getMatchId)
                .collect(Collectors.toSet());
        return new RatingFacts(byMatch, card.ratedBy(), ratedMatchIds, selfGaps(playerId, card));
    }

    /** Each self-assessment's mean distance to today's card, oldest first. */
    private List<Double> selfGaps(UUID playerId, PlayerCard card) {
        List<SelfAssessment> history = new ArrayList<>(
                assessments.findByPlayerIdAndSportCodeOrderByCreatedAtDesc(playerId, card.sportCode()));
        Collections.reverse(history);
        List<Double> gaps = new ArrayList<>();
        for (SelfAssessment assessment : history) {
            OptionalDouble gap = card.categories().stream()
                    .filter(line -> line.value().isPresent() && assessment.getScores().containsKey(line.code()))
                    .mapToDouble(line -> Math.abs(assessment.getScores().get(line.code()) - line.value().getAsDouble()))
                    .average();
            gap.ifPresent(gaps::add);
        }
        return gaps;
    }
}
