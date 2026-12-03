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
