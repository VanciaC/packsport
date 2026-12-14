-- #270: on a leisure match, the opponent can be a team of the app, picked by its code. Its captain
-- or a manager accepts and ticks who played, or declines; the request waits this long since it was
-- sent (2 days, then the side is composed by hand). Null once answered, and for any other match:
-- a side B with a team and no pending request is a confirmed opponent, the match is "vérifié".
ALTER TABLE match ADD COLUMN opponent_pending_since TIMESTAMP WITH TIME ZONE;

CREATE INDEX match_opponent_pending ON match (side_b_team_id) WHERE opponent_pending_since IS NOT NULL;
