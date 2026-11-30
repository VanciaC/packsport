-- #92: images uploaded by players. The file itself lives in the image storage (a local
-- folder, or an S3 bucket such as RustFS locally), under the image's id; this table describes it.
CREATE TABLE image (
    id           UUID PRIMARY KEY,
    format       TEXT        NOT NULL, -- what it is for: PROFILE_PHOTO
    content_type TEXT        NOT NULL, -- of the stored file, always re-encoded by the API
    width        INT         NOT NULL CHECK (width > 0),
    height       INT         NOT NULL CHECK (height > 0),
    size_bytes   INT         NOT NULL CHECK (size_bytes > 0),
    created_at   TIMESTAMPTZ NOT NULL
);

-- US-03: the profile photo. Deleting the image clears the reference.
ALTER TABLE player
    ADD COLUMN photo_image_id UUID REFERENCES image (id) ON DELETE SET NULL;
