-- #292: a search that forgives typos and ranks what it finds. pg_trgm compares texts by their
-- groups of three letters ("soc", "occ", "cce"...): "socer lyon" still finds "soccer ... lyon".
-- The index serves both its similarity and the LIKE '%word%' of the search.
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX center_search_text_trgm ON center USING gin (search_text gin_trgm_ops);
