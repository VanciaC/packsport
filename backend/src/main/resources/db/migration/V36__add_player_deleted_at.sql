-- US-06: a player who deletes their account. The row stays, so the matches of the others keep
-- their players, stats and the ratings given; everything personal is wiped (the application
-- does it: name, tag, photo, sex, playing profile) and the row becomes a nameless guest shown as
-- "Joueur supprimé". Never claimable, never rated again.
ALTER TABLE player
    ADD COLUMN deleted_at TIMESTAMP WITH TIME ZONE,
    ADD CONSTRAINT player_deleted_is_guest CHECK (deleted_at IS NULL OR guest);
