-- #244: rating closes early once every player of the match with an account has finished (rated
-- or skipped each teammate, and rated their own side). One row per match, for the window it
-- closed: entering the score again opens a new window, which this row no longer closes.
CREATE TABLE rating_closure
(
    match_id         UUID                     NOT NULL PRIMARY KEY REFERENCES match (id) ON DELETE CASCADE,
    -- The score_entered_at of the window this closure ends.
    score_entered_at TIMESTAMP WITH TIME ZONE NOT NULL,
    closed_at        TIMESTAMP WITH TIME ZONE NOT NULL
);
