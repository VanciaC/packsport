-- US-58 (#187): a rater can sign a rating, so the rated player sees who gave it. Anonymous by
-- default; the rater can change it, like the values, while rating is open (72 h).
ALTER TABLE player_rating
    ADD COLUMN signed BOOLEAN NOT NULL DEFAULT FALSE;
