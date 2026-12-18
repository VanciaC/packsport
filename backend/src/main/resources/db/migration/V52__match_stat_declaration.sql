-- #350: each player declares their own goals and assists; the manager of their side accepts or
-- corrects them. A declaration counts only once accepted, when it becomes match_player_stat.
CREATE TABLE match_stat_declaration
(
    match_id    UUID                     NOT NULL,
    player_id   UUID                     NOT NULL,
    stat_code   TEXT                     NOT NULL,
    value       INT                      NOT NULL,
    declared_at TIMESTAMP WITH TIME ZONE NOT NULL,
    PRIMARY KEY (match_id, player_id, stat_code),
    -- A player taken out of the match takes their declaration with them.
    FOREIGN KEY (match_id, player_id) REFERENCES match_player (match_id, player_id) ON DELETE CASCADE,
    CONSTRAINT match_stat_declaration_value_not_negative CHECK (value >= 0)
);
