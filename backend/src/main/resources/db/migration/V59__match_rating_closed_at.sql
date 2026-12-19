-- #396: when rating closed early, every player having finished. The match's stats close with it,
-- unless a player's declaration or a request for their stats still waits for an answer.
ALTER TABLE match ADD COLUMN rating_closed_at TIMESTAMP WITH TIME ZONE;
