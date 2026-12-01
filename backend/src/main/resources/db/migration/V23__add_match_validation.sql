-- US-16 (#35): a leisure match is validated by its creator, or by itself 72 h after it was
-- created in the app (computed from created_at, nothing to store then). Once validated, its
-- score and stats can't change any more.
ALTER TABLE match
    ADD COLUMN validated_at TIMESTAMP WITH TIME ZONE,
    ADD COLUMN validated_by UUID REFERENCES player (id);
