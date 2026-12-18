-- #357: the player who sent a friend request learns it was accepted ("Léa a accepté ta demande"
-- in "Du nouveau !") until they see it. Friendships accepted before count as seen.
ALTER TABLE friendship
    ADD COLUMN acceptance_seen BOOLEAN NOT NULL DEFAULT TRUE;
