-- #373: the match sheet is filled player by player with what is known.

-- A stat nobody remembers ("Je sais plus") is kept as null and counts as zero. The checks on
-- negative values still hold: a null passes a CHECK.
ALTER TABLE match_player_stat ALTER COLUMN value DROP NOT NULL;
ALTER TABLE match_stat_declaration ALTER COLUMN value DROP NOT NULL;

-- The manager of a side asked one of its players for their stats ("Lui demander"), until they
-- declare them or the manager fills them in.
CREATE TABLE match_stat_request
(
    match_id  UUID                     NOT NULL,
    player_id UUID                     NOT NULL,
    asked_by  UUID                     NOT NULL REFERENCES player (id),
    asked_at  TIMESTAMP WITH TIME ZONE NOT NULL,
    PRIMARY KEY (match_id, player_id),
    -- A player taken out of the match takes the request with them.
    FOREIGN KEY (match_id, player_id) REFERENCES match_player (match_id, player_id) ON DELETE CASCADE
);

-- The manager entered other stats than the ones a player declared: the player is told, until
-- they have seen it.
CREATE TABLE match_stat_correction
(
    match_id     UUID                     NOT NULL,
    player_id    UUID                     NOT NULL,
    corrected_by UUID                     NOT NULL REFERENCES player (id),
    corrected_at TIMESTAMP WITH TIME ZONE NOT NULL,
    PRIMARY KEY (match_id, player_id),
    FOREIGN KEY (match_id, player_id) REFERENCES match_player (match_id, player_id) ON DELETE CASCADE
);
