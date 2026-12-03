-- US-52: the link a match creator or a team captain shares with a guest, so they take back their
-- profile (matches, stats, ratings received) with an account. One per guest at most: a new link
-- replaces the old. Single use, valid 7 days. Only a SHA-256 of the token is stored, like the
-- email links (account_token): the link attaches an identity, so a copy of the database must not
-- be enough to use it.
CREATE TABLE guest_claim
(
    guest_id   UUID                     NOT NULL PRIMARY KEY REFERENCES player (id) ON DELETE CASCADE,
    token_hash VARCHAR(64)              NOT NULL,
    created_by UUID                     NOT NULL REFERENCES player (id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT guest_claim_token_hash_unique UNIQUE (token_hash)
);

-- A guest merged into an existing account (US-52): their match_player rows take the account's id.
-- With ON UPDATE CASCADE, PostgreSQL moves what hangs on those rows in the same statement: stats,
-- ratings received, man-of-the-match votes, "pas assez vu". A row deleted would cascade instead,
-- and delete them: these actions run at once, even on a DEFERRABLE constraint.
ALTER TABLE match_player_stat
    DROP CONSTRAINT match_player_stat_match_id_player_id_fkey,
    ADD CONSTRAINT match_player_stat_match_id_player_id_fkey
        FOREIGN KEY (match_id, player_id) REFERENCES match_player (match_id, player_id)
            ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE player_rating
    DROP CONSTRAINT player_rating_match_id_rater_id_fkey,
    DROP CONSTRAINT player_rating_match_id_rated_id_fkey,
    ADD CONSTRAINT player_rating_match_id_rater_id_fkey
        FOREIGN KEY (match_id, rater_id) REFERENCES match_player (match_id, player_id)
            ON DELETE CASCADE ON UPDATE CASCADE DEFERRABLE INITIALLY DEFERRED,
    ADD CONSTRAINT player_rating_match_id_rated_id_fkey
        FOREIGN KEY (match_id, rated_id) REFERENCES match_player (match_id, player_id)
            ON DELETE CASCADE ON UPDATE CASCADE DEFERRABLE INITIALLY DEFERRED;

ALTER TABLE man_of_the_match_vote
    DROP CONSTRAINT man_of_the_match_vote_match_id_voter_id_fkey,
    DROP CONSTRAINT man_of_the_match_vote_match_id_voted_id_fkey,
    ADD CONSTRAINT man_of_the_match_vote_match_id_voter_id_fkey
        FOREIGN KEY (match_id, voter_id) REFERENCES match_player (match_id, player_id)
            ON DELETE CASCADE ON UPDATE CASCADE DEFERRABLE INITIALLY DEFERRED,
    ADD CONSTRAINT man_of_the_match_vote_match_id_voted_id_fkey
        FOREIGN KEY (match_id, voted_id) REFERENCES match_player (match_id, player_id)
            ON DELETE CASCADE ON UPDATE CASCADE DEFERRABLE INITIALLY DEFERRED;

ALTER TABLE rating_skip
    DROP CONSTRAINT rating_skip_match_id_rater_id_fkey,
    DROP CONSTRAINT rating_skip_match_id_skipped_id_fkey,
    ADD CONSTRAINT rating_skip_match_id_rater_id_fkey
        FOREIGN KEY (match_id, rater_id) REFERENCES match_player (match_id, player_id)
            ON DELETE CASCADE ON UPDATE CASCADE DEFERRABLE INITIALLY DEFERRED,
    ADD CONSTRAINT rating_skip_match_id_skipped_id_fkey
        FOREIGN KEY (match_id, skipped_id) REFERENCES match_player (match_id, player_id)
            ON DELETE CASCADE ON UPDATE CASCADE DEFERRABLE INITIALLY DEFERRED;

ALTER TABLE team_rating
    DROP CONSTRAINT team_rating_match_id_rater_id_fkey,
    ADD CONSTRAINT team_rating_match_id_rater_id_fkey
        FOREIGN KEY (match_id, rater_id) REFERENCES match_player (match_id, player_id)
            ON DELETE CASCADE ON UPDATE CASCADE DEFERRABLE INITIALLY DEFERRED;
