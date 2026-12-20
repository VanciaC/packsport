-- #394: what the player ticked "Marquer comme fait" in a news panel, so the row leaves the panels
-- and the counts on every device, and no reminder is pushed for it. The key says which piece of
-- news, e.g. 'rate:<match id>' or 'stats:<match id>:A'; a key ending with the time of the latest
-- event ('declarations:<match id>:<epoch millis>') lets a new event show the row again. Old rows
-- are purged.
CREATE TABLE news_done
(
    player_id UUID                     NOT NULL REFERENCES player (id) ON DELETE CASCADE,
    item_key  VARCHAR(200)             NOT NULL,
    done_at   TIMESTAMP WITH TIME ZONE NOT NULL,
    PRIMARY KEY (player_id, item_key)
);

CREATE INDEX news_done_done_at_idx ON news_done (done_at);
