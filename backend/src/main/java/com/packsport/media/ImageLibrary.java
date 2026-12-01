package com.packsport.media;

import com.packsport.media.internal.service.ImageService;
import org.springframework.stereotype.Service;

import java.util.UUID;

/**
 * Public entry point of the media module: other modules store an image for a use, keep its
 * id, and give the apps its URL. Images never change: a new photo is a new image, so the
 * apps and browsers can cache an URL forever.
 */
@Service
public class ImageLibrary {

    private static final String URL_PREFIX = "/api/images/";

    private final ImageService images;

    public ImageLibrary(ImageService images) {
        this.images = images;
    }

    /**
     * Checks the upload, crops it to the format around its center and stores it. Joins the
     * caller's transaction.
     *
     * @throws InvalidImageException if it is not a JPEG, PNG or WebP image the API can read
     */
    public StoredImage store(byte[] upload, ImageFormat format) {
        return store(upload, format, null);
    }

    /**
     * Same, keeping the area the player framed (US-03) before cropping it to the format.
     *
     * @param crop null to crop around the center
     * @throws InvalidImageException if it is not an image the API can read
     */
    public StoredImage store(byte[] upload, ImageFormat format, CropArea crop) {
        UUID id = images.store(upload, format, crop);
        return new StoredImage(id, urlOf(id));
    }

    /** Deletes the image; its file goes once the caller's transaction commits. Unknown ids are ignored. */
    public void delete(UUID id) {
        images.delete(id);
    }

    /** The URL the apps read an image at, relative to the API. Null for no image. */
    public static String urlOf(UUID id) {
        return id == null ? null : URL_PREFIX + id;
    }
}
