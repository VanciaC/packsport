package com.packsport.media.internal.service;

import com.packsport.media.CropArea;
import com.packsport.media.ImageFormat;
import com.packsport.media.internal.model.Image;
import com.packsport.media.internal.repository.ImageRepository;
import com.packsport.media.internal.storage.ImageStorage;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.util.Optional;
import java.util.UUID;

/**
 * Keeps the image rows and the stored files together. The file is written inside the
 * transaction, after the row: if writing fails, the row is rolled back. A deleted image's file
 * goes after the commit: if the transaction is rolled back, the file is still there.
 */
@Service
public class ImageService {

    private final ImageRepository images;
    private final ImageStorage storage;
    private final ImageProcessor processor;

    public ImageService(ImageRepository images, ImageStorage storage, ImageProcessor processor) {
        this.images = images;
        this.storage = storage;
        this.processor = processor;
    }

    @Transactional
    public UUID store(byte[] upload, ImageFormat format, CropArea crop) {
        ImageProcessor.ProcessedImage processed = processor.process(upload, format, crop);
        Image image = images.saveAndFlush(new Image(format, processed.contentType(), processed.width(),
                processed.height(), processed.content().length));
        storage.put(image.storageKey(), processed.content(), processed.contentType());
        return image.getId();
    }

    @Transactional
    public void delete(UUID id) {
        images.findById(id).ifPresent(image -> {
            images.delete(image);
            String key = image.storageKey();
            afterCommit(() -> storage.delete(key));
        });
    }

    /** The image's type and bytes, for the public URL. Empty for an unknown id or a missing file. */
    @Transactional(readOnly = true)
    public Optional<ImageContent> load(UUID id) {
        return images.findById(id).flatMap(image -> storage.get(image.storageKey())
                .map(bytes -> new ImageContent(image.getContentType(), bytes)));
    }

    public record ImageContent(String contentType, byte[] bytes) {
    }

    private static void afterCommit(Runnable action) {
        if (!TransactionSynchronizationManager.isSynchronizationActive()) {
            action.run();
            return;
        }
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                action.run();
            }
        });
    }
}
