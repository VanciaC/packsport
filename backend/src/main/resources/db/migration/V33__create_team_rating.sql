-- US-55: players rate the collective performance of a side after a match, theirs and,
-- if they wish, the other one, on criteria configured per sport like rating_category.

CREATE TABLE team_rating_category
(
    id            UUID    NOT NULL PRIMARY KEY DEFAULT gen_random_uuid(),
    sport_id      UUID    NOT NULL REFERENCES sport (id),
    code          TEXT    NOT NULL,
    name          TEXT    NOT NULL,
    display_order INT     NOT NULL,
    active        BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT team_rating_category_code_unique UNIQUE (sport_id, code),
    CONSTRAINT team_rating_category_code_format CHECK (code ~ '^[A-Z][A-Z0-9_]*$')
);

INSERT INTO team_rating_category (sport_id, code, name, display_order)
SELECT s.id, v.code, v.name, v.display_order
FROM sport s,
     (VALUES ('COHESION', 'Cohesion', 1),
             ('COMMUNICATION', 'Communication', 2),
             ('SPIRIT', 'Team spirit', 3),
             ('ORGANISATION', 'Organisation', 4)) AS v (code, name, display_order)
WHERE s.code = 'FOOTBALL';

-- One row per match, rater and rated side: sending again replaces it, as for player_rating.
CREATE TABLE team_rating
(
    id         UUID                     NOT NULL PRIMARY KEY,
    match_id   UUID                     NOT NULL,
    rater_id   UUID                     NOT NULL,
    side       TEXT                     NOT NULL,
    sport_code TEXT                     NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT team_rating_unique UNIQUE (match_id, rater_id, side),
    CONSTRAINT team_rating_side CHECK (side IN ('A', 'B')),
    -- RG-01: the rater attended the match. Checked at commit, like player_rating (V14).
    FOREIGN KEY (match_id, rater_id) REFERENCES match_player (match_id, player_id)
        ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED
);

-- One value per criterion, from 1 to 10 by half points (RG-06), as player_rating_score (V17).
CREATE TABLE team_rating_score
(
    rating_id     UUID          NOT NULL REFERENCES team_rating (id) ON DELETE CASCADE,
    category_code TEXT          NOT NULL,
    value         NUMERIC(3, 1) NOT NULL,
    PRIMARY KEY (rating_id, category_code),
    CONSTRAINT team_rating_score_value_range CHECK (value BETWEEN 1 AND 10 AND value * 2 = trunc(value * 2))
);
