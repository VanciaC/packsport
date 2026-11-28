-- Match score (US-15). Stored as periods so every sport fits the same table:
-- one period in football, one per set in badminton (spec §7.11).
CREATE TABLE match_score_period
(
    match_id     UUID NOT NULL REFERENCES match (id) ON DELETE CASCADE,
    -- Position of the period in the match, from 0.
    period_index INT  NOT NULL,
    side_a       INT  NOT NULL,
    side_b       INT  NOT NULL,
    PRIMARY KEY (match_id, period_index),
    CONSTRAINT match_score_period_index_not_negative CHECK (period_index >= 0),
    CONSTRAINT match_score_period_points_not_negative CHECK (side_a >= 0 AND side_b >= 0)
);

-- Who entered the score and when. Both set together, or both NULL (no score yet).
ALTER TABLE match
    ADD COLUMN score_entered_by UUID REFERENCES player (id),
    ADD COLUMN score_entered_at TIMESTAMP WITH TIME ZONE,
    ADD CONSTRAINT match_score_entered_together
        CHECK ((score_entered_by IS NULL) = (score_entered_at IS NULL));
