package com.packsport.rating.internal.service;

import com.packsport.rating.internal.model.SelfAssessment;
import com.packsport.rating.internal.repository.SelfAssessmentRepository;
import com.packsport.sport.UnknownSportException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Map;
import java.util.Optional;
import java.util.OptionalDouble;
import java.util.UUID;

/**
 * Puts the latest self-assessment next to the card (US-30, RG-15). The others' view comes
 * from {@link PlayerCardService}, so both screens always agree; the self-assessment is only
 * read here, never mixed into the card's values (US-04).
 */
@Service
@Transactional(readOnly = true)
public class ViewComparisonService {

    private final PlayerCardService cards;
    private final SelfAssessmentRepository assessments;

    public ViewComparisonService(PlayerCardService cards, SelfAssessmentRepository assessments) {
        this.cards = cards;
        this.assessments = assessments;
    }

    /**
     * @return the comparison, or empty if no player has this id
     * @throws UnknownSportException if the sport is not active
     */
    public Optional<ViewComparison> compare(UUID playerId, String sportCode) {
        return cards.card(playerId, sportCode).map(card -> {
            Optional<SelfAssessment> latest =
                    assessments.findFirstByPlayerIdAndSportCodeOrderByCreatedAtDesc(playerId, card.sportCode());
            Map<String, Double> selfScores = latest.map(SelfAssessment::getScores).orElse(Map.of());
            return new ViewComparison(
                    card.sportCode(),
                    latest.map(SelfAssessment::getCreatedAt).orElse(null),
                    latest.map(SelfAssessment::getComment).orElse(null),
                    card.ratedBy(),
                    card.categories().stream()
                            .map(line -> new ViewComparison.Line(line.code(), line.name(), line.value(),
                                    self(selfScores, line.code())))
                            .toList());
        });
    }

    /** A category added to the sport after the self-assessment has no self value. */
    private static OptionalDouble self(Map<String, Double> scores, String code) {
        Double value = scores.get(code);
        return value == null ? OptionalDouble.empty() : OptionalDouble.of(value);
    }
}
