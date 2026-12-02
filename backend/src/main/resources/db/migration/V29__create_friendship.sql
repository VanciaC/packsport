-- Friends (#86): a player asks another to be friends; once accepted, they can invite each other
-- to their teams and matches. One row per pair, whoever asked: accepted_at stays NULL while the
-- request is pending. Declining, cancelling or unfriending deletes the row.
CREATE TABLE friendship
(
    id           UUID PRIMARY KEY,
    requester_id UUID                     NOT NULL REFERENCES player (id) ON DELETE CASCADE,
    addressee_id UUID                     NOT NULL REFERENCES player (id) ON DELETE CASCADE,
    created_at   TIMESTAMP WITH TIME ZONE NOT NULL,
    accepted_at  TIMESTAMP WITH TIME ZONE,
    CONSTRAINT friendship_not_self CHECK (requester_id <> addressee_id)
);

-- One link per pair, in either direction: Bob asking Alice after Alice asked Bob is the same pair.
CREATE UNIQUE INDEX friendship_pair ON friendship (LEAST(requester_id, addressee_id), GREATEST(requester_id, addressee_id));
CREATE INDEX friendship_addressee ON friendship (addressee_id);
