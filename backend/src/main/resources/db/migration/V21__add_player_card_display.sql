-- US-03 (#20): what the player shows on their card. Shown by default: a player who picks a
-- position or a strong foot wants it seen; hiding it keeps the choice.
ALTER TABLE player
    ADD COLUMN show_position    BOOLEAN NOT NULL DEFAULT TRUE,
    ADD COLUMN show_strong_foot BOOLEAN NOT NULL DEFAULT TRUE;
