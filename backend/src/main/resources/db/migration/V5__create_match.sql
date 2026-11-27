-- Match module. A match copies its format (players per side, substitutes) from its
-- sport at creation time, so later changes to the sport don't rewrite history.
CREATE TABLE match
(
    id               UUID                     NOT NULL PRIMARY KEY,
    sport_code       TEXT                     NOT NULL REFERENCES sport (code),
    played_at        TIMESTAMP WITH TIME ZONE NOT NULL,
    -- Free text until centers exist (US-13).
    location         TEXT,
    players_per_side INT                      NOT NULL,
    max_substitutes  INT                      NOT NULL,
    -- NULL means the default name ("Team A" / "Team B"), translated by the apps.
    side_a_name      TEXT,
    side_b_name      TEXT,
    created_at       TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT match_players_per_side_positive CHECK (players_per_side > 0),
    CONSTRAINT match_max_substitutes_not_negative CHECK (max_substitutes >= 0),
    CONSTRAINT match_location_length CHECK (char_length(location) BETWEEN 1 AND 100),
    CONSTRAINT match_side_a_name_length CHECK (char_length(side_a_name) BETWEEN 1 AND 30),
    CONSTRAINT match_side_b_name_length CHECK (char_length(side_b_name) BETWEEN 1 AND 30)
);

-- Players present at a match and their side (US-14). The primary key keeps
-- a player from appearing twice, including on both sides.
CREATE TABLE match_player
(
    match_id  UUID NOT NULL REFERENCES match (id) ON DELETE CASCADE,
    player_id UUID NOT NULL REFERENCES player (id),
    side      TEXT NOT NULL,
    PRIMARY KEY (match_id, player_id),
    CONSTRAINT match_player_side_valid CHECK (side IN ('A', 'B'))
);

CREATE INDEX match_player_player_id_idx ON match_player (player_id);
