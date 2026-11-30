-- Email confirmation (US-01) and password reset (US-02).
-- NULL until the player clicks the link of the confirmation email. An unconfirmed
-- player can still use the app; the apps remind them to confirm.
ALTER TABLE account
    ADD COLUMN email_verified_at TIMESTAMP WITH TIME ZONE;

-- Single-use tokens sent by email. Only a SHA-256 hash is stored: a leaked database
-- gives no usable link.
CREATE TABLE account_token
(
    id         UUID                     NOT NULL PRIMARY KEY,
    account_id UUID                     NOT NULL REFERENCES account (id) ON DELETE CASCADE,
    purpose    TEXT                     NOT NULL,
    token_hash TEXT                     NOT NULL UNIQUE,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    -- Set when the link is used, or when a newer action makes it pointless. NULL = usable.
    used_at    TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT account_token_purpose_valid CHECK (purpose IN ('CONFIRM_EMAIL', 'RESET_PASSWORD'))
);

-- Counting the emails sent recently, to limit how many one account can trigger.
CREATE INDEX account_token_account_purpose_idx ON account_token (account_id, purpose, created_at);
