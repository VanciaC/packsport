-- US-65 (#317): more kinds of pieces, and the settings of the card. The looks already picked keep
-- their pieces; the new columns start where every card starts.
ALTER TABLE player_card_reward DROP CONSTRAINT player_card_reward_kind_check;
ALTER TABLE player_card_reward ADD CONSTRAINT player_card_reward_kind_check
    CHECK (kind IN ('BACKGROUND', 'FRAME', 'ACCENT', 'AURA', 'RATING_SHAPE', 'RATING_STYLE'));

ALTER TABLE player_card_look
    ADD COLUMN aura           VARCHAR(40) NOT NULL DEFAULT 'CLASSIC',
    ADD COLUMN rating_shape   VARCHAR(40) NOT NULL DEFAULT 'CLASSIC',
    ADD COLUMN rating_style   VARCHAR(40) NOT NULL DEFAULT 'CLASSIC',
    ADD COLUMN opacity        INTEGER     NOT NULL DEFAULT 90 CHECK (opacity BETWEEN 10 AND 100),
    ADD COLUMN veil           BOOLEAN     NOT NULL DEFAULT TRUE,
    ADD COLUMN crest          BOOLEAN     NOT NULL DEFAULT TRUE,
    ADD COLUMN animated       BOOLEAN     NOT NULL DEFAULT TRUE,
    ADD COLUMN shirt_number   INTEGER     NOT NULL DEFAULT 10 CHECK (shirt_number BETWEEN 1 AND 99),
    ADD COLUMN team_colour_1  VARCHAR(7)  NOT NULL DEFAULT '#4F8BFF',
    ADD COLUMN team_colour_2  VARCHAR(7)  NOT NULL DEFAULT '#FF3B5C';
