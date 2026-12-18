-- #349: against a confirmed team of the app, the score side A entered waits for that team's
-- answer ("Score correct", or a contest, #297) for 2 days; past it, the score stands. Matches
-- recorded before keep none: their score stands as it did.
ALTER TABLE match
    -- Since when the answer is waited for; null when none is.
    ADD COLUMN score_answer_since TIMESTAMP WITH TIME ZONE;
