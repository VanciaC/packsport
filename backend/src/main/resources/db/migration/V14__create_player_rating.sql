-- Ratings players give each other after a match (US-20). One row per rater, rated
-- player and match; the values per category live in player_rating_score.
-- Both players must have attended the match: the foreign keys to match_player keep
-- anyone else out, and deleting a match deletes its ratings.
CREATE TABLE player_rating
(
    id         UUID                     NOT NULL PRIMARY KEY,
    match_id   UUID                     NOT NULL,
    rater_id   UUID                     NOT NULL,
    rated_id   UUID                     NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL,
    -- A rater sends one rating per player and match; sending again replaces it.
    CONSTRAINT player_rating_unique UNIQUE (match_id, rater_id, rated_id),
    -- RG-03: no self-rating within a match (self-assessment is separate, US-04).
    CONSTRAINT player_rating_not_self CHECK (rater_id <> rated_id),
    -- Checked at commit (DEFERRABLE INITIALLY DEFERRED): Hibernate inserts entities before
    -- element collections, so a match and its ratings saved in one transaction (tests,
    -- seeders) would otherwise insert player_rating before match_player.
    FOREIGN KEY (match_id, rater_id) REFERENCES match_player (match_id, player_id)
        ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED,
    FOREIGN KEY (match_id, rated_id) REFERENCES match_player (match_id, player_id)
        ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED
);

-- The card of a player reads every rating they received.
CREATE INDEX player_rating_rated_id_idx ON player_rating (rated_id);

-- One value per category. The codes come from rating_category of the match's sport,
-- checked by the application, like the stat codes of match_player_stat.
CREATE TABLE player_rating_score
(
    rating_id     UUID NOT NULL REFERENCES player_rating (id) ON DELETE CASCADE,
    category_code TEXT NOT NULL,
    value         INT  NOT NULL,
    PRIMARY KEY (rating_id, category_code),
    -- RG-06: ratings go from 1 to 10 (half stars in the apps).
    CONSTRAINT player_rating_score_value_range CHECK (value BETWEEN 1 AND 10)
);
