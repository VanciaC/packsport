-- Sport module: sports and their configuration are data, not code (spec §7.11).
-- Adding a sport = one migration like this one + one SportRules implementation.

CREATE TABLE sport
(
    id               UUID    NOT NULL PRIMARY KEY DEFAULT gen_random_uuid(),
    code             TEXT    NOT NULL UNIQUE,
    name             TEXT    NOT NULL,
    -- Default format. A match may use another one (e.g. 7 vs 7 in football, US-13).
    players_per_side INT     NOT NULL,
    active           BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT sport_code_format CHECK (code ~ '^[A-Z][A-Z0-9_]*$'),
    CONSTRAINT sport_players_per_side_positive CHECK (players_per_side > 0)
);

-- Categories players rate each other on. Never deleted, only deactivated,
-- so past ratings keep pointing to a valid category (US-47).
CREATE TABLE rating_category
(
    id            UUID    NOT NULL PRIMARY KEY DEFAULT gen_random_uuid(),
    sport_id      UUID    NOT NULL REFERENCES sport (id),
    code          TEXT    NOT NULL,
    name          TEXT    NOT NULL,
    display_order INT     NOT NULL,
    -- False for categories rated apart from the radar chart, like fair play (spec §4.1).
    in_radar      BOOLEAN NOT NULL,
    active        BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT rating_category_code_unique UNIQUE (sport_id, code),
    CONSTRAINT rating_category_code_format CHECK (code ~ '^[A-Z][A-Z0-9_]*$')
);

-- Numeric stats tracked per player and per match (goals, assists, aces...).
CREATE TABLE stat_definition
(
    id            UUID    NOT NULL PRIMARY KEY DEFAULT gen_random_uuid(),
    sport_id      UUID    NOT NULL REFERENCES sport (id),
    code          TEXT    NOT NULL,
    name          TEXT    NOT NULL,
    display_order INT     NOT NULL,
    active        BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT stat_definition_code_unique UNIQUE (sport_id, code),
    CONSTRAINT stat_definition_code_format CHECK (code ~ '^[A-Z][A-Z0-9_]*$')
);

-- Football, the only sport configured in the MVP.
-- Names are English defaults; the apps translate them by code.
INSERT INTO sport (code, name, players_per_side)
VALUES ('FOOTBALL', 'Football', 5);

INSERT INTO rating_category (sport_id, code, name, display_order, in_radar)
SELECT s.id, v.code, v.name, v.display_order, v.in_radar
FROM sport s,
     (VALUES ('SPEED', 'Speed', 1, TRUE),
             ('TECHNIQUE', 'Technique', 2, TRUE),
             ('PASSING', 'Passing', 3, TRUE),
             ('SHOOTING', 'Shooting', 4, TRUE),
             ('DEFENDING', 'Defending', 5, TRUE),
             ('TEAMWORK', 'Teamwork', 6, TRUE),
             ('FAIR_PLAY', 'Fair play', 7, FALSE)) AS v (code, name, display_order, in_radar)
WHERE s.code = 'FOOTBALL';

INSERT INTO stat_definition (sport_id, code, name, display_order)
SELECT s.id, v.code, v.name, v.display_order
FROM sport s,
     (VALUES ('GOALS', 'Goals', 1),
             ('ASSISTS', 'Assists', 2)) AS v (code, name, display_order)
WHERE s.code = 'FOOTBALL';
