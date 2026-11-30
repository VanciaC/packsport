package com.packsport.media;

import java.util.UUID;

/**
 * An image once stored.
 *
 * @param url where the apps read it, relative to the API: {@code /api/images/{id}}
 */
public record StoredImage(UUID id, String url) {
}
