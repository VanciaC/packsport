package com.packsport.media.internal.storage;

import java.util.Optional;

/**
 * Where image files live, by key ({@code profile_photo/<id>.jpg}). Like a Laravel filesystem
 * disk: {@link LocalImageStorage} (a folder) or {@link S3ImageStorage} (an S3 bucket),
 * chosen by {@code packsport.storage.type}.
 */
public interface ImageStorage {

    void put(String key, byte[] content, String contentType);

    /** Empty if no file has this key. */
    Optional<byte[]> get(String key);

    /** Does nothing if no file has this key. */
    void delete(String key);
}
