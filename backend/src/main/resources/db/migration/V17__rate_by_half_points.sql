-- RG-06 (spec v0.3): ratings go from 1 to 10 by steps of 0.5, as the apps' sliders do (#113).
-- numeric(3,1) holds 1.0 to 10.0 exactly; existing whole values convert as they are (7 → 7.0).
-- `value * 2 = trunc(value * 2)` keeps the half points only: 7.5 passes, 7.3 does not.

ALTER TABLE player_rating_score
    DROP CONSTRAINT player_rating_score_value_range,
    ALTER COLUMN value TYPE NUMERIC(3, 1),
    ADD CONSTRAINT player_rating_score_value_range
        CHECK (value BETWEEN 1 AND 10 AND value * 2 = trunc(value * 2));

ALTER TABLE self_assessment_score
    DROP CONSTRAINT self_assessment_score_value_range,
    ALTER COLUMN value TYPE NUMERIC(3, 1),
    ADD CONSTRAINT self_assessment_score_value_range
        CHECK (value BETWEEN 1 AND 10 AND value * 2 = trunc(value * 2));
