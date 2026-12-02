-- #183: the player's sex, so the apps speak to and about them with the right agreement
-- ("Notée", "Femme du match"). Null = not defined: texts stay masculine. Set once: at sign-up,
-- or later in the profile while still null; never changed afterwards. Not shown on the card.
ALTER TABLE player
    ADD COLUMN sex TEXT,
    ADD CONSTRAINT player_sex_valid CHECK (sex IN ('MAN', 'WOMAN'));
