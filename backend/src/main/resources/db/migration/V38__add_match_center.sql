-- #89: a match, or a challenge for one, points to a center of the list. The free-text location
-- stays: it is the fallback when the center is not in the list, and, when one is picked, a copy of
-- "name, city" that every screen already shows. Centers are never deleted (only made inactive).
ALTER TABLE match ADD COLUMN center_id UUID REFERENCES center (id);
CREATE INDEX match_center_id_idx ON match (center_id);

ALTER TABLE team_challenge ADD COLUMN center_id UUID REFERENCES center (id);
