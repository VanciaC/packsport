-- #56 (US-35): the badges a player unlocked. The catalogue lives in code, one class per badge
-- (spec §7.8); a row only says which level of a badge the player reached, since when, and
-- whether they saw it ("Nouveau badge !").
CREATE TABLE player_badge (
    id          UUID PRIMARY KEY,
    player_id   UUID         NOT NULL REFERENCES player (id) ON DELETE CASCADE,
    sport_code  VARCHAR(30)  NOT NULL,
    code        VARCHAR(40)  NOT NULL,
    level       INTEGER      NOT NULL CHECK (level >= 1),
    unlocked_at TIMESTAMP WITH TIME ZONE NOT NULL,
    seen_at     TIMESTAMP WITH TIME ZONE,
    CONSTRAINT player_badge_unique UNIQUE (player_id, sport_code, code)
);

-- US-56: badges with a title unlock it as an atout for the card.
INSERT INTO sport_atout (sport_id, code, title, position_code, starter, display_order)
SELECT s.id, v.code, v.title, NULL, FALSE, v.display_order
FROM sport s,
     (VALUES ('LOYAL', 'Fidèle au poste', 6),
             ('GLOBE_TROTTER', 'Globe-trotter', 7),
             ('PLAYMAKER', 'Le distributeur', 8),
             ('WELL_KNOWN', 'Connu dans le quartier', 9),
             ('HARD_WORK', 'Travail payant', 10),
             ('LUCID', 'Lucide', 11)) AS v (code, title, display_order)
WHERE s.code = 'FOOTBALL';
