-- A team's invitation link (US-08): one per team at most, used by as many people as the captain
-- shares it with, until a captain turns it off (the row is deleted) or makes a new one (a new
-- token: the old link stops working). The token is kept as it is, not hashed: the captain must be
-- able to copy the link again, and it only lets someone join this one team.
CREATE TABLE team_invite_link
(
    team_id    UUID                     NOT NULL PRIMARY KEY REFERENCES team (id) ON DELETE CASCADE,
    token      VARCHAR(32)              NOT NULL,
    created_by UUID                     NOT NULL REFERENCES player (id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT team_invite_link_token_unique UNIQUE (token)
);
