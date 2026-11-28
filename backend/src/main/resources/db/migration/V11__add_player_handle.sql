-- Player identity (US-01): a nickname and a real name, at least one of the two.
-- Players with an account also get a 3-character tag, like a game handle:
-- "Zizou#K7Q". Two players may share a nickname; nickname + tag is unique.
-- Guests (no account) only have a name and no tag (US-12); claiming the profile
-- (US-52) gives them one.
ALTER TABLE player
    ADD COLUMN nickname  TEXT,
    ADD COLUMN full_name TEXT,
    ADD COLUMN tag       TEXT;

-- Existing rows: guests were named by the match creator, other players chose a name.
UPDATE player
SET full_name = display_name
WHERE guest;

UPDATE player
SET nickname = display_name
WHERE NOT guest;

-- Existing players with an account-to-be get distinct tags (001, 002...).
-- New tags are random, drawn by the application.
UPDATE player p
SET tag = numbered.tag
FROM (SELECT id, upper(lpad(to_hex(row_number() OVER (ORDER BY created_at, id)), 3, '0')) AS tag
      FROM player
      WHERE NOT guest) AS numbered
WHERE p.id = numbered.id;

ALTER TABLE player
    DROP COLUMN display_name,
    ADD CONSTRAINT player_name_present CHECK (nickname IS NOT NULL OR full_name IS NOT NULL),
    ADD CONSTRAINT player_nickname_length CHECK (char_length(nickname) BETWEEN 1 AND 30),
    ADD CONSTRAINT player_full_name_length CHECK (char_length(full_name) BETWEEN 1 AND 60),
    ADD CONSTRAINT player_tag_format CHECK (tag ~ '^[A-Z0-9]{3}$'),
    ADD CONSTRAINT player_tag_only_with_account CHECK (guest = (tag IS NULL));

-- The handle is the name shown (nickname, else real name) plus the tag,
-- unique without regard to case.
CREATE UNIQUE INDEX player_handle_unique
    ON player (lower(coalesce(nickname, full_name)), tag)
    WHERE tag IS NOT NULL;
