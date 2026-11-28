-- Guest players (US-12): added by a match creator, without an account.
-- They are ordinary player rows, so matches and ratings point to them like any player
-- and claiming the profile later (US-52) only attaches an account to the row.
ALTER TABLE player
    ADD COLUMN guest BOOLEAN NOT NULL DEFAULT FALSE;
