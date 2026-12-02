-- Team handles (US-53): like a player's, a 3-character tag after the name, "Les Bleus#X4K", so a
-- team is found by its full handle and never by a search listing every team of the app.
ALTER TABLE team
    ADD COLUMN tag TEXT;

-- Existing teams get distinct tags (001, 002...). New tags are random, drawn by the application.
UPDATE team t
SET tag = numbered.tag
FROM (SELECT id, upper(lpad(to_hex(row_number() OVER (ORDER BY created_at, id)), 3, '0')) AS tag
      FROM team) AS numbered
WHERE t.id = numbered.id;

ALTER TABLE team
    ALTER COLUMN tag SET NOT NULL,
    ADD CONSTRAINT team_tag_format CHECK (tag ~ '^[A-Z0-9]{3}$');

-- The handle is unique without regard to case.
CREATE UNIQUE INDEX team_handle_unique ON team (lower(name), tag);

-- A team challenges another one to a match to come (US-53). Any member of the challenging team
-- sends it, any member of the challenged team answers. Accepting creates the match (match_id).
-- A pending challenge expires at kickoff: nothing to update, the date says it.
CREATE TABLE team_challenge
(
    id                 UUID PRIMARY KEY,
    challenger_team_id UUID                     NOT NULL REFERENCES team (id) ON DELETE CASCADE,
    challenged_team_id UUID                     NOT NULL REFERENCES team (id) ON DELETE CASCADE,
    sent_by            UUID                     NOT NULL REFERENCES player (id) ON DELETE CASCADE,
    played_at          TIMESTAMP WITH TIME ZONE NOT NULL,
    location           TEXT,
    players_per_side   INTEGER                  NOT NULL CHECK (players_per_side > 0),
    status             TEXT                     NOT NULL CHECK (status IN ('PENDING', 'ACCEPTED', 'DECLINED')),
    answered_by        UUID REFERENCES player (id) ON DELETE SET NULL,
    answered_at        TIMESTAMP WITH TIME ZONE,
    match_id           UUID REFERENCES match (id) ON DELETE SET NULL,
    created_at         TIMESTAMP WITH TIME ZONE NOT NULL,
    CHECK (challenger_team_id <> challenged_team_id)
);

CREATE INDEX team_challenge_challenger ON team_challenge (challenger_team_id);
CREATE INDEX team_challenge_challenged ON team_challenge (challenged_team_id);

-- Each side of a match remembers the team it came from (US-53); null for a side composed by
-- hand. The match keeps its own copy of the line-ups: a team changing later changes no match.
ALTER TABLE match
    ADD COLUMN side_a_team_id UUID REFERENCES team (id) ON DELETE SET NULL,
    ADD COLUMN side_b_team_id UUID REFERENCES team (id) ON DELETE SET NULL;
