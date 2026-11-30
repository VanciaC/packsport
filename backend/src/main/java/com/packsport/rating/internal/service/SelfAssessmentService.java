package com.packsport.rating.internal.service;

import com.packsport.player.PlayerDirectory;
import com.packsport.rating.internal.model.SelfAssessment;
import com.packsport.rating.internal.repository.SelfAssessmentRepository;
import com.packsport.sport.UnknownSportException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
@Transactional(readOnly = true)
public class SelfAssessmentService {

    private final SelfAssessmentRepository assessments;
    private final RatingCategories categories;
    private final PlayerDirectory players;

    public SelfAssessmentService(
            SelfAssessmentRepository assessments, RatingCategories categories, PlayerDirectory players) {
        this.assessments = assessments;
        this.categories = categories;
        this.players = players;
    }

    /**
     * Records a new self-assessment (US-04). The previous ones stay, for the history.
     * Same form as a match rating: every active category of the sport, from 1 to 10,
     * plus an optional comment shown in the history.
     *
     * @throws UnknownSportException    if the sport is not active
     * @throws IllegalArgumentException if the player is a guest, a category is unknown or
     *                                  missing, a value is outside the scale (RG-06), or the
     *                                  comment is too long
     */
    @Transactional
    public SelfAssessment assess(UUID playerId, String sportCode, Map<String, Integer> scores, String comment) {
        // Guests have no account, so they can't call the API; checked anyway, it's a business rule.
        if (players.isGuest(playerId)) {
            throw new IllegalArgumentException("A guest cannot self-assess");
        }
        categories.checkComplete(sportCode, scores.keySet());
        return assessments.save(new SelfAssessment(playerId, sportCode, scores, comment, Instant.now()));
    }

    /** Every self-assessment of the player in this sport, newest first. Empty if none yet. */
    public List<SelfAssessment> history(UUID playerId, String sportCode) {
        return assessments.findByPlayerIdAndSportCodeOrderByCreatedAtDesc(playerId, sportCode);
    }
}
