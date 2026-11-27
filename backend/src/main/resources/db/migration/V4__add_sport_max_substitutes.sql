-- Substitutes a side may bring on top of players_per_side. Default for the sport;
-- each match keeps its own copy and may change it.
ALTER TABLE sport
    ADD COLUMN max_substitutes INT NOT NULL DEFAULT 0,
    ADD CONSTRAINT sport_max_substitutes_not_negative CHECK (max_substitutes >= 0);

UPDATE sport SET max_substitutes = 5 WHERE code = 'FOOTBALL';
