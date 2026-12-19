-- #371: the tips a player has already seen (the welcome tour, then one tip per screen the first time
-- it opens). Kept by the API, not on the device, so a tip seen on the phone doesn't come back on
-- the computer. Deleted with the account.
CREATE TABLE account_tip
(
    account_id UUID NOT NULL REFERENCES account (id) ON DELETE CASCADE,
    tip        TEXT NOT NULL,
    PRIMARY KEY (account_id, tip)
);
