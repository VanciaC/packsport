-- Match formats a sport allows (US-13): the number of players per side. A match must
-- use one of them; sport.players_per_side stays the default and must be one of them.
CREATE TABLE sport_format
(
    sport_id         UUID NOT NULL REFERENCES sport (id),
    players_per_side INT  NOT NULL,
    PRIMARY KEY (sport_id, players_per_side),
    CONSTRAINT sport_format_players_per_side_positive CHECK (players_per_side > 0)
);

-- Football: 5 a side by default, 7, 8 and 11 a side possible.
INSERT INTO sport_format (sport_id, players_per_side)
SELECT s.id, v.players_per_side
FROM sport s,
     (VALUES (5), (7), (8), (11)) AS v (players_per_side)
WHERE s.code = 'FOOTBALL';
