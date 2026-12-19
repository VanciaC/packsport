-- #380: the devices a player receives pushes on (Web Push for now, the PWA). One row per browser
-- subscription: the push service URL and the keys that encrypt the message for that browser only.
-- A browser that logs in with another player moves its row to them (the endpoint stays unique).
-- Deleted with the account (US-06, by the notification module).
CREATE TABLE push_subscription
(
    id           UUID PRIMARY KEY,
    player_id    UUID                     NOT NULL REFERENCES player (id) ON DELETE CASCADE,
    endpoint     TEXT                     NOT NULL UNIQUE,
    p256dh       TEXT                     NOT NULL,
    auth         TEXT                     NOT NULL,
    user_agent   TEXT,
    created_at   TIMESTAMP WITH TIME ZONE NOT NULL,
    last_used_at TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE INDEX push_subscription_player_idx ON push_subscription (player_id);

-- #380: the push categories a player turned off. No row: every category is on (the default once
-- the player allowed pushes on a device).
CREATE TABLE push_preferences
(
    player_id         UUID PRIMARY KEY REFERENCES player (id) ON DELETE CASCADE,
    matches           BOOLEAN NOT NULL,
    ratings           BOOLEAN NOT NULL,
    friends_and_teams BOOLEAN NOT NULL,
    card_and_badges   BOOLEAN NOT NULL
);
