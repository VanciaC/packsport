-- US-62 (#300): the rewards that customise a card. The catalogue lives in code, like the badges';
-- a row says since when a player has a reward and whether they saw it ("Du nouveau !").
CREATE TABLE player_card_reward (
    id          UUID PRIMARY KEY,
    player_id   UUID        NOT NULL REFERENCES player (id) ON DELETE CASCADE,
    sport_code  VARCHAR(30) NOT NULL,
    kind        VARCHAR(20) NOT NULL CHECK (kind IN ('BACKGROUND', 'FRAME', 'ACCENT')),
    code        VARCHAR(40) NOT NULL,
    unlocked_at TIMESTAMP WITH TIME ZONE NOT NULL,
    seen_at     TIMESTAMP WITH TIME ZONE,
    CONSTRAINT player_card_reward_unique UNIQUE (player_id, sport_code, kind, code)
);

-- The look a player picked, one per sport; no row means the default card.
CREATE TABLE player_card_look (
    id         UUID PRIMARY KEY,
    player_id  UUID        NOT NULL REFERENCES player (id) ON DELETE CASCADE,
    sport_code VARCHAR(30) NOT NULL,
    background VARCHAR(40) NOT NULL,
    frame      VARCHAR(40) NOT NULL,
    accent     VARCHAR(40) NOT NULL,
    CONSTRAINT player_card_look_unique UNIQUE (player_id, sport_code)
);
