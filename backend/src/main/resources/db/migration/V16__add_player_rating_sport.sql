-- The player card (US-29) is per sport: it reads every rating a player received in one
-- sport. The sport is copied from the match when the rating is saved (a match never
-- changes sport), so the card needs no join with the match module's tables.
ALTER TABLE player_rating
    ADD COLUMN sport_code TEXT REFERENCES sport (code);

UPDATE player_rating r
SET sport_code = m.sport_code
FROM match m
WHERE m.id = r.match_id;

ALTER TABLE player_rating
    ALTER COLUMN sport_code SET NOT NULL;

-- The card query: ratings received by one player in one sport.
DROP INDEX player_rating_rated_id_idx;
CREATE INDEX player_rating_rated_sport_idx ON player_rating (rated_id, sport_code);
