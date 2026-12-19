-- A player was put in a match by someone else (a friend recording it, a team's manager saying
-- who played, an accepted challenge): the player is told, until they open the match.
-- No foreign key to match_player: Hibernate may write this row before the player's row of the
-- same match. Match takes the row away when the player leaves the match.
CREATE TABLE match_player_addition
(
    match_id  UUID                     NOT NULL REFERENCES match (id) ON DELETE CASCADE,
    player_id UUID                     NOT NULL REFERENCES player (id) ON DELETE CASCADE,
    added_by  UUID                     NOT NULL REFERENCES player (id) ON DELETE CASCADE,
    added_at  TIMESTAMP WITH TIME ZONE NOT NULL,
    PRIMARY KEY (match_id, player_id)
);
