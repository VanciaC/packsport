-- US-25 (#45): each player who played votes for the man of the match, once per match, and can
-- change their vote while it is open (the ratings' 72 h). Both players must have played: the
-- foreign keys to match_player keep anyone else out, and deleting a match deletes its votes.
CREATE TABLE man_of_the_match_vote
(
    match_id   UUID                     NOT NULL,
    voter_id   UUID                     NOT NULL,
    voted_id   UUID                     NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL,
    PRIMARY KEY (match_id, voter_id),
    CONSTRAINT man_of_the_match_vote_not_self CHECK (voter_id <> voted_id),
    -- Deferred like player_rating's (V14): checked at commit.
    FOREIGN KEY (match_id, voter_id) REFERENCES match_player (match_id, player_id)
        ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED,
    FOREIGN KEY (match_id, voted_id) REFERENCES match_player (match_id, player_id)
        ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED
);

-- The card counts the matches a player was voted man of the match in.
CREATE INDEX man_of_the_match_vote_voted_idx ON man_of_the_match_vote (voted_id);

-- Whether the card shows how many times the player was man of the match (US-25).
ALTER TABLE player
    ADD COLUMN show_man_of_the_match BOOLEAN NOT NULL DEFAULT TRUE;
