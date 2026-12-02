-- US-21 (#41): "Pas assez vu". A player says they did not see enough of a teammate to rate
-- them: that teammate gets no rating from them and no longer counts as left to rate. A skip is
-- not a rating, so it never weighs on a median; rating the player later removes the skip.
CREATE TABLE rating_skip
(
    match_id   UUID                     NOT NULL,
    rater_id   UUID                     NOT NULL,
    skipped_id UUID                     NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    PRIMARY KEY (match_id, rater_id, skipped_id),
    CONSTRAINT rating_skip_not_self CHECK (rater_id <> skipped_id),
    -- Both played the match; deleting the match deletes its skips. Deferred like player_rating's.
    FOREIGN KEY (match_id, rater_id) REFERENCES match_player (match_id, player_id)
        ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED,
    FOREIGN KEY (match_id, skipped_id) REFERENCES match_player (match_id, player_id)
        ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED
);
