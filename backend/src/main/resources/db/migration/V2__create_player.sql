-- Player module: one row per player registered in PackSport.
-- Ratings and radar stats live in the rating module, not here.
CREATE TABLE player
(
    id           UUID                     NOT NULL PRIMARY KEY,
    display_name TEXT                     NOT NULL,
    created_at   TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT player_display_name_length CHECK (char_length(display_name) BETWEEN 1 AND 50)
);
