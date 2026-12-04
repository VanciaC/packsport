-- US-07 (#175): a team's crest, an image its captain or managers upload. Deleting the image only
-- drops the link: the team stays.
ALTER TABLE team
    ADD COLUMN crest_image_id UUID REFERENCES image (id) ON DELETE SET NULL;

-- US-10: one captain per team, and managers ("responsables") the captain names, who run the
-- team with them.
ALTER TABLE team_member DROP CONSTRAINT team_member_role_valid;
ALTER TABLE team_member
    ADD CONSTRAINT team_member_role_valid CHECK (role IN ('CAPTAIN', 'MANAGER', 'MEMBER'));
