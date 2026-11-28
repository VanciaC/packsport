-- Team module (US-07). A team belongs to one sport and groups the players who play
-- together regularly. Its creator becomes its first captain.
CREATE TABLE team
(
    id         UUID                     NOT NULL PRIMARY KEY,
    sport_code TEXT                     NOT NULL REFERENCES sport (code),
    name       TEXT                     NOT NULL,
    -- One of a fixed palette, readable on the player card in light and dark mode.
    -- NULL means no colour chosen. The apps translate the names.
    color      TEXT,
    created_by UUID                     NOT NULL REFERENCES player (id),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT team_name_length CHECK (char_length(name) BETWEEN 1 AND 50),
    CONSTRAINT team_color_valid CHECK (color IN ('RED', 'ORANGE', 'YELLOW', 'GREEN', 'SKY_BLUE',
                                                 'BLUE', 'PURPLE', 'PINK', 'BLACK', 'WHITE'))
);

-- Members of a team and their role. The primary key keeps a player from joining
-- the same team twice; a player may belong to several teams (US-09).
CREATE TABLE team_member
(
    team_id   UUID                     NOT NULL REFERENCES team (id) ON DELETE CASCADE,
    player_id UUID                     NOT NULL REFERENCES player (id),
    role      TEXT                     NOT NULL,
    joined_at TIMESTAMP WITH TIME ZONE NOT NULL,
    PRIMARY KEY (team_id, player_id),
    CONSTRAINT team_member_role_valid CHECK (role IN ('CAPTAIN', 'MEMBER'))
);

CREATE INDEX team_member_player_id_idx ON team_member (player_id);
