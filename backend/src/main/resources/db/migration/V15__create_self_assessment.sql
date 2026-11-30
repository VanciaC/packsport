-- Self-assessments (US-04): a player rates themselves per sport, at sign-up and whenever
-- they want. Each one is a new row, never changed, so the history shows how the player's
-- view of themselves evolves. Kept apart from player_rating: it never counts in the
-- rating given by others, and the radar overlays the latest one (US-30, RG-15).
CREATE TABLE self_assessment
(
    id         UUID                     NOT NULL PRIMARY KEY,
    player_id  UUID                     NOT NULL REFERENCES player (id) ON DELETE CASCADE,
    sport_code TEXT                     NOT NULL REFERENCES sport (code),
    -- Optional note shown in the history, e.g. "Back to club football".
    comment    TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT self_assessment_comment_length CHECK (char_length(comment) BETWEEN 1 AND 200)
);

-- History and latest assessment of a player in a sport, newest first.
CREATE INDEX self_assessment_player_sport_idx ON self_assessment (player_id, sport_code, created_at DESC);

-- One value per category, like player_rating_score.
CREATE TABLE self_assessment_score
(
    assessment_id UUID NOT NULL REFERENCES self_assessment (id) ON DELETE CASCADE,
    category_code TEXT NOT NULL,
    value         INT  NOT NULL,
    PRIMARY KEY (assessment_id, category_code),
    -- RG-06: same 1 to 10 scale as the ratings given by others.
    CONSTRAINT self_assessment_score_value_range CHECK (value BETWEEN 1 AND 10)
);
