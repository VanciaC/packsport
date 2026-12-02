-- Team invitations (#86): a captain invites one of their friends; the player joins the team as a
-- member once they accept. Only pending invitations are stored: accepting adds a team_member
-- row and deletes the invitation, declining deletes it.
CREATE TABLE team_invitation
(
    team_id    UUID                     NOT NULL REFERENCES team (id) ON DELETE CASCADE,
    player_id  UUID                     NOT NULL REFERENCES player (id) ON DELETE CASCADE,
    invited_by UUID                     NOT NULL REFERENCES player (id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    PRIMARY KEY (team_id, player_id)
);

CREATE INDEX team_invitation_player ON team_invitation (player_id);
