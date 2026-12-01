-- US-03 (#20): the positions a sport offers are data of the sport (spec §7.11), like its
-- rating categories and stats. Names are English defaults; the apps translate them by code.
CREATE TABLE sport_position
(
    id            UUID    NOT NULL PRIMARY KEY DEFAULT gen_random_uuid(),
    sport_id      UUID    NOT NULL REFERENCES sport (id),
    code          TEXT    NOT NULL,
    name          TEXT    NOT NULL,
    display_order INT     NOT NULL,
    active        BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT sport_position_code_unique UNIQUE (sport_id, code),
    CONSTRAINT sport_position_code_format CHECK (code ~ '^[A-Z][A-Z0-9_]*$')
);

INSERT INTO sport_position (sport_id, code, name, display_order)
SELECT s.id, v.code, v.name, v.display_order
FROM sport s,
     (VALUES ('GOALKEEPER', 'Goalkeeper', 1),
             ('DEFENDER', 'Defender', 2),
             ('MIDFIELDER', 'Midfielder', 3),
             ('FORWARD', 'Forward', 4),
             ('VERSATILE', 'Versatile', 5)) AS v (code, name, display_order)
WHERE s.code = 'FOOTBALL';

-- A trait of the person, whatever the sport. Null until the player picks one.
ALTER TABLE player
    ADD COLUMN strong_foot TEXT,
    ADD CONSTRAINT player_strong_foot_valid CHECK (strong_foot IN ('RIGHT', 'LEFT', 'BOTH'));

-- The favourite position, one per sport the player plays. The code comes from
-- sport_position of that sport, checked by the application (as match stats are).
CREATE TABLE player_position
(
    player_id     UUID NOT NULL REFERENCES player (id) ON DELETE CASCADE,
    sport_code    TEXT NOT NULL REFERENCES sport (code),
    position_code TEXT NOT NULL,
    PRIMARY KEY (player_id, sport_code)
);
