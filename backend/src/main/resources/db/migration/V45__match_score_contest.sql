-- #297: on a match against a confirmed team of the app, that team can contest the score with the
-- real one. The creator (side A) and the team (side B) then answer in turn, accepting the score
-- proposed or proposing another, within 2 days of the contest; else the match is deleted.
ALTER TABLE match
    -- When the contest was opened; null when the score is not contested.
    ADD COLUMN score_contested_at TIMESTAMP WITH TIME ZONE,
    -- Who proposed the score on the table, and the side that must answer it.
    ADD COLUMN score_proposed_by UUID REFERENCES player (id),
    ADD COLUMN score_answer_side TEXT,
    -- When both agreed on a contested score: it is final from then on.
    ADD COLUMN score_agreed_at TIMESTAMP WITH TIME ZONE,
    ADD CONSTRAINT match_score_answer_side_valid CHECK (score_answer_side IN ('A', 'B')),
    ADD CONSTRAINT match_score_contest_together
        CHECK ((score_contested_at IS NULL) = (score_proposed_by IS NULL)
            AND (score_contested_at IS NULL) = (score_answer_side IS NULL));

CREATE INDEX match_score_contested ON match (score_contested_at) WHERE score_contested_at IS NOT NULL;

-- The score on the table, by period like match_score_period. Empty when none is contested.
CREATE TABLE match_score_proposal
(
    match_id     UUID NOT NULL REFERENCES match (id) ON DELETE CASCADE,
    period_index INT  NOT NULL,
    side_a       INT  NOT NULL,
    side_b       INT  NOT NULL,
    PRIMARY KEY (match_id, period_index),
    CONSTRAINT match_score_proposal_index_not_negative CHECK (period_index >= 0),
    CONSTRAINT match_score_proposal_points_not_negative CHECK (side_a >= 0 AND side_b >= 0)
);
