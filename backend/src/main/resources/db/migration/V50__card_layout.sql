-- #338: where the photo and the overall rating sit on the card. Every card starts as it is: the photo
-- on the right.
ALTER TABLE player_card_look
    ADD COLUMN layout VARCHAR(20) NOT NULL DEFAULT 'PHOTO_RIGHT'
        CHECK (layout IN ('PHOTO_RIGHT', 'PHOTO_CENTER', 'PHOTO_LEFT'));

ALTER TABLE player_favourite_card
    ADD COLUMN layout VARCHAR(20) NOT NULL DEFAULT 'PHOTO_RIGHT'
        CHECK (layout IN ('PHOTO_RIGHT', 'PHOTO_CENTER', 'PHOTO_LEFT'));
