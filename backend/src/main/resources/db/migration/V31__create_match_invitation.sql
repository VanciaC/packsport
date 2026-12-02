-- Match invitations (US-54, #86): a player of a match, or its creator, invites one of their
-- friends to a side. A pending invitation holds a spot on that side. Only pending invitations are
-- stored: accepting adds a match_player row and deletes the invitation, declining deletes it.
-- Once the match is played, a pending invitation has expired: it is ignored, nothing to update.
CREATE TABLE match_invitation
(
    match_id   UUID                     NOT NULL REFERENCES match (id) ON DELETE CASCADE,
    player_id  UUID                     NOT NULL REFERENCES player (id) ON DELETE CASCADE,
    side       TEXT                     NOT NULL CHECK (side IN ('A', 'B')),
    invited_by UUID                     NOT NULL REFERENCES player (id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    PRIMARY KEY (match_id, player_id)
);

CREATE INDEX match_invitation_player ON match_invitation (player_id);
