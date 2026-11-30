package com.packsport.media.internal.model;

import com.packsport.media.ImageFormat;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.UUID;

/**
 * A stored image: the row describes it, the file sits in the image storage under {@link #storageKey()}.
 * Never modified: a new upload is a new image.
 */
@Entity
@Table(name = "image")
public class Image {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ImageFormat format;

    @Column(name = "content_type", nullable = false)
    private String contentType;

    @Column(nullable = false)
    private int width;

    @Column(nullable = false)
    private int height;

    @Column(name = "size_bytes", nullable = false)
    private int sizeBytes;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    /** Required by JPA. Not meant to be called by application code. */
    protected Image() {
    }

    public Image(ImageFormat format, String contentType, int width, int height, int sizeBytes) {
        this.format = format;
        this.contentType = contentType;
        this.width = width;
        this.height = height;
        this.sizeBytes = sizeBytes;
        this.createdAt = Instant.now();
    }

    /** The file's name in the storage, grouped by format: {@code profile_photo/<id>.jpg}. */
    public String storageKey() {
        return storageKey(id, format, contentType);
    }

    public static String storageKey(UUID id, ImageFormat format, String contentType) {
        String extension = "image/png".equals(contentType) ? "png" : "jpg";
        return format.name().toLowerCase() + "/" + id + "." + extension;
    }

    public UUID getId() {
        return id;
    }

    public ImageFormat getFormat() {
        return format;
    }

    public String getContentType() {
        return contentType;
    }

    public int getWidth() {
        return width;
    }

    public int getHeight() {
        return height;
    }

    public int getSizeBytes() {
        return sizeBytes;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
