-- #50 (RG-18): the card can be filtered on the current season. A season starts on the 1st of
-- this month and lasts a year: September in football, like the French amateur season.
ALTER TABLE sport
    ADD COLUMN season_start_month INT NOT NULL DEFAULT 9,
    ADD CONSTRAINT sport_season_start_month_valid CHECK (season_start_month BETWEEN 1 AND 12);
