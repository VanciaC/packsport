-- US-59 (#188): when a player last looked at their card, in one sport, and what it held then.
-- Ratings counted since then show a badge; a "last match" other than the one seen shows face
-- down until the player turns it over. One row per player and sport, replaced on each look.
CREATE TABLE card_view
(
    player_id          UUID                     NOT NULL REFERENCES player (id) ON DELETE CASCADE,
    sport_code         TEXT                     NOT NULL,
    seen_at            TIMESTAMP WITH TIME ZONE NOT NULL,
    -- How many ratings the card counted then (locked matches left out, RG-04).
    seen_rating_count  INTEGER                  NOT NULL CHECK (seen_rating_count >= 0),
    -- The match "Dernier match" showed then; null if none.
    last_match_id      UUID REFERENCES match (id) ON DELETE SET NULL,
    PRIMARY KEY (player_id, sport_code)
);
