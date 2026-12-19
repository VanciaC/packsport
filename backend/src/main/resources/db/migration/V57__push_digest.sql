-- #382: what the periodic check already pushed to a player, so each piece of news is pushed once:
-- a match to rate, the reminder before its rating closes, a new match card or new ratings since
-- the card was last seen, a badge level, a card reward. The key says which, e.g.
-- 'rate-reminder:<match id>' or 'badge:FOOTBALL:FIRST_GOAL:1'. Old rows are purged.
CREATE TABLE push_digest
(
    player_id UUID                     NOT NULL REFERENCES player (id) ON DELETE CASCADE,
    item_key  VARCHAR(200)             NOT NULL,
    sent_at   TIMESTAMP WITH TIME ZONE NOT NULL,
    PRIMARY KEY (player_id, item_key)
);

CREATE INDEX push_digest_sent_at_idx ON push_digest (sent_at);
