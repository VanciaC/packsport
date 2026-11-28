-- Account module (#15, US-01). An account is how a player logs in. The player row
-- holds the identity (nickname, name, tag); the account holds the credentials.
-- Guests are players without an account.
CREATE TABLE account
(
    id            UUID                     NOT NULL PRIMARY KEY,
    player_id     UUID                     NOT NULL UNIQUE REFERENCES player (id),
    -- Stored lower-cased by the application; the unique index ignores case anyway.
    email         TEXT                     NOT NULL,
    -- BCrypt hash, never the password itself.
    password_hash TEXT                     NOT NULL,
    created_at    TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT account_email_length CHECK (char_length(email) BETWEEN 3 AND 254)
);

CREATE UNIQUE INDEX account_email_unique ON account (lower(email));

-- Refresh tokens: long-lived, exchanged for a new access token (JWT) and a new
-- refresh token each time (rotation). Only a SHA-256 hash is stored, like a password.
-- All tokens of one login share a session_id: reusing an old token revokes the whole
-- session, since it means the token was stolen.
CREATE TABLE refresh_token
(
    id         UUID                     NOT NULL PRIMARY KEY,
    account_id UUID                     NOT NULL REFERENCES account (id) ON DELETE CASCADE,
    session_id UUID                     NOT NULL,
    token_hash TEXT                     NOT NULL UNIQUE,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    -- Set when the token is exchanged or the session is closed. NULL = still usable.
    revoked_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE INDEX refresh_token_session_id_idx ON refresh_token (session_id);
