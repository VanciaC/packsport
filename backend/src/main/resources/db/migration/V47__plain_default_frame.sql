-- US-69 (#325): the default frame is now a plain one; the card everyone had, "La Classique", is
-- unlocked by the first match. The looks already picked with it keep it: the card falls back on the
-- plain frame by itself for a player who has not played yet.
UPDATE player_card_look SET frame = 'ORIGINAL' WHERE frame = 'CLASSIC';
