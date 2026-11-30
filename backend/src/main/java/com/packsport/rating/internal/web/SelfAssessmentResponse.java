package com.packsport.rating.internal.web;

import com.packsport.rating.internal.model.SelfAssessment;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;

/** JSON representation of a self-assessment. */
record SelfAssessmentResponse(UUID id, String sportCode, Map<String, Integer> scores, Instant createdAt) {

    static SelfAssessmentResponse from(SelfAssessment assessment) {
        return new SelfAssessmentResponse(assessment.getId(), assessment.getSportCode(),
                assessment.getScores(), assessment.getCreatedAt());
    }
}
