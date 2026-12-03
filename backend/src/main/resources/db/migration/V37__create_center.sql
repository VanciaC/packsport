-- #89: the sports centers a match can be played at, imported from Data ES, the census of sports
-- facilities of the French sports ministry (Licence Ouverte 2.0: free reuse, the source must be
-- cited). One row per installation (a center), with its number of five-a-side pitches. Imported
-- into our own table rather than searched live: our ids stay stable, and the app works when the
-- source is down. A center gone from the source stays, inactive, for the matches that point to it.
CREATE TABLE center
(
    id           UUID                     NOT NULL PRIMARY KEY,
    source       TEXT                     NOT NULL,
    external_id  TEXT                     NOT NULL,
    name         TEXT                     NOT NULL,
    address      TEXT,
    postal_code  TEXT,
    city         TEXT                     NOT NULL,
    city_code    TEXT,
    latitude     DOUBLE PRECISION,
    longitude    DOUBLE PRECISION,
    pitch_count  INT                      NOT NULL CHECK (pitch_count >= 1),
    owner_type   TEXT,
    url          TEXT,
    -- Name and city in lower case without accents: "evry" finds "Évry-Courcouronnes".
    search_text  TEXT                     NOT NULL,
    active       BOOLEAN                  NOT NULL,
    imported_at  TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT center_source_external_id_unique UNIQUE (source, external_id)
);
