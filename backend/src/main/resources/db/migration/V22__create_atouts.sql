-- US-56 (#102): the "atout" line of the card, picked among the atouts a player unlocked.
-- Data of the sport, like its positions. The titles are what the card shows, in French: they
-- are names, not labels to translate. `starter` atouts are open to every player from the start,
-- one per position; the others will be unlocked by achievements (US-35, #56).
CREATE TABLE sport_atout
(
    id            UUID    NOT NULL PRIMARY KEY DEFAULT gen_random_uuid(),
    sport_id      UUID    NOT NULL REFERENCES sport (id),
    code          TEXT    NOT NULL,
    title         TEXT    NOT NULL,
    -- The position it suits, if any: for the apps to suggest it, never a restriction.
    position_code TEXT,
    starter       BOOLEAN NOT NULL DEFAULT FALSE,
    display_order INT     NOT NULL,
    active        BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT sport_atout_code_unique UNIQUE (sport_id, code),
    CONSTRAINT sport_atout_code_format CHECK (code ~ '^[A-Z][A-Z0-9_]*$')
);

INSERT INTO sport_atout (sport_id, code, title, position_code, starter, display_order)
SELECT s.id, v.code, v.title, v.position_code, TRUE, v.display_order
FROM sport s,
     (VALUES ('LAST_LINE', 'Le dernier rempart', 'GOALKEEPER', 1),
             ('WALL', 'Le mur', 'DEFENDER', 2),
             ('METRONOME', 'Le métronome', 'MIDFIELDER', 3),
             ('POACHER', 'Le renard des surfaces', 'FORWARD', 4),
             ('SWISS_KNIFE', 'Le couteau suisse', 'VERSATILE', 5)) AS v (code, title, position_code, display_order)
WHERE s.code = 'FOOTBALL';

-- The atout a player shows, one per sport, and whether the card shows it (as for the position).
CREATE TABLE player_atout
(
    player_id  UUID NOT NULL REFERENCES player (id) ON DELETE CASCADE,
    sport_code TEXT NOT NULL REFERENCES sport (code),
    atout_code TEXT NOT NULL,
    PRIMARY KEY (player_id, sport_code)
);

ALTER TABLE player
    ADD COLUMN show_atout BOOLEAN NOT NULL DEFAULT TRUE;
