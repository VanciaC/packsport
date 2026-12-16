-- US-74 (#336): a new kind of piece, the number of the overall rating, and two settings of the card.
-- Every card starts as it is: the plain number, a frame in its own metal, the change shown.
ALTER TABLE player_card_reward DROP CONSTRAINT player_card_reward_kind_check;
ALTER TABLE player_card_reward ADD CONSTRAINT player_card_reward_kind_check
    CHECK (kind IN ('BACKGROUND', 'FRAME', 'ACCENT', 'AURA', 'RATING_SHAPE', 'RATING_STYLE', 'RATING_NUMBER'));

ALTER TABLE player_liked_piece DROP CONSTRAINT player_liked_piece_kind_check;
ALTER TABLE player_liked_piece ADD CONSTRAINT player_liked_piece_kind_check
    CHECK (kind IN ('BACKGROUND', 'FRAME', 'ACCENT', 'AURA', 'RATING_SHAPE', 'RATING_STYLE', 'RATING_NUMBER'));

ALTER TABLE player_card_look
    ADD COLUMN rating_number VARCHAR(40) NOT NULL DEFAULT 'CLASSIC',
    ADD COLUMN frame_dyed    BOOLEAN     NOT NULL DEFAULT FALSE,
    ADD COLUMN trend         BOOLEAN     NOT NULL DEFAULT TRUE;

ALTER TABLE player_favourite_card
    ADD COLUMN rating_number VARCHAR(40) NOT NULL DEFAULT 'CLASSIC',
    ADD COLUMN frame_dyed    BOOLEAN     NOT NULL DEFAULT FALSE,
    ADD COLUMN trend         BOOLEAN     NOT NULL DEFAULT TRUE;
