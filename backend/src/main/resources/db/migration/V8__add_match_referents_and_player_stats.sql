-- Who manages a match (US-17). Each side may have a referent, a player of that side
-- with an account. A side without a referent is managed by the match creator.
-- Only these players enter the score and the stats, to limit cheating.
ALTER TABLE match
    ADD COLUMN created_by         UUID REFERENCES player (id),
    ADD COLUMN side_a_referent_id UUID REFERENCES player (id),
    ADD COLUMN side_b_referent_id UUID REFERENCES player (id);

-- Matches created before this migration don't know their creator: use a player with
-- an account from the match (side A first), or any player of the match as a last resort.
UPDATE match m
SET created_by = COALESCE(
        (SELECT mp.player_id
         FROM match_player mp
                  JOIN player p ON p.id = mp.player_id
         WHERE mp.match_id = m.id
           AND NOT p.guest
         ORDER BY mp.side, mp.player_id
         LIMIT 1),
        (SELECT mp.player_id
         FROM match_player mp
         WHERE mp.match_id = m.id
         ORDER BY mp.side, mp.player_id
         LIMIT 1));

ALTER TABLE match
    ALTER COLUMN created_by SET NOT NULL;

-- Stats of each player for each match (US-17), one row per stat: goals, assists...
-- The codes come from stat_definition of the match's sport, checked by the application.
-- The foreign key to match_player keeps stats for players who did not attend out.
CREATE TABLE match_player_stat
(
    match_id   UUID                     NOT NULL,
    player_id  UUID                     NOT NULL,
    stat_code  TEXT                     NOT NULL,
    value      INT                      NOT NULL,
    entered_by UUID                     NOT NULL REFERENCES player (id),
    entered_at TIMESTAMP WITH TIME ZONE NOT NULL,
    PRIMARY KEY (match_id, player_id, stat_code),
    FOREIGN KEY (match_id, player_id) REFERENCES match_player (match_id, player_id) ON DELETE CASCADE,
    CONSTRAINT match_player_stat_value_not_negative CHECK (value >= 0)
);
