-- US-67 (#320): the cards a player composed and keeps, to put one back in one tap. The same
-- columns as player_card_look; the title is the atout's code, null for a card without one.
CREATE TABLE player_favourite_card (
    id            UUID PRIMARY KEY,
    player_id     UUID        NOT NULL REFERENCES player (id) ON DELETE CASCADE,
    sport_code    VARCHAR(30) NOT NULL,
    background    VARCHAR(40) NOT NULL,
    frame         VARCHAR(40) NOT NULL,
    accent        VARCHAR(40) NOT NULL,
    aura          VARCHAR(40) NOT NULL,
    rating_shape  VARCHAR(40) NOT NULL,
    rating_style  VARCHAR(40) NOT NULL,
    opacity       INTEGER     NOT NULL CHECK (opacity BETWEEN 10 AND 100),
    veil          BOOLEAN     NOT NULL,
    crest         BOOLEAN     NOT NULL,
    animated      BOOLEAN     NOT NULL,
    shirt_number  INTEGER     NOT NULL CHECK (shirt_number BETWEEN 1 AND 99),
    team_colour_1 VARCHAR(7)  NOT NULL,
    team_colour_2 VARCHAR(7)  NOT NULL,
    title_code    VARCHAR(60),
    created_at    TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE INDEX player_favourite_card_player ON player_favourite_card (player_id, sport_code);

-- The pieces a player likes, found again in the favourites tab of the editor.
CREATE TABLE player_liked_piece (
    id         UUID PRIMARY KEY,
    player_id  UUID        NOT NULL REFERENCES player (id) ON DELETE CASCADE,
    sport_code VARCHAR(30) NOT NULL,
    kind       VARCHAR(20) NOT NULL
        CHECK (kind IN ('BACKGROUND', 'FRAME', 'ACCENT', 'AURA', 'RATING_SHAPE', 'RATING_STYLE')),
    code       VARCHAR(40) NOT NULL,
    liked_at   TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT player_liked_piece_unique UNIQUE (player_id, sport_code, kind, code)
);
