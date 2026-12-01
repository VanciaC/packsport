package com.packsport.media.internal.service;

import com.drew.imaging.ImageMetadataReader;
import com.drew.metadata.Metadata;
import com.drew.metadata.exif.ExifIFD0Directory;
import com.packsport.media.CropArea;
import com.packsport.media.ImageFormat;
import com.packsport.media.InvalidImageException;
import org.springframework.stereotype.Component;

import javax.imageio.IIOImage;
import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.ImageWriteParam;
import javax.imageio.ImageWriter;
import javax.imageio.stream.ImageInputStream;
import javax.imageio.stream.ImageOutputStream;
import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.util.Iterator;

/**
 * Turns an upload into the stored image (#92). Everything is checked on the bytes, never on
 * the file name or the type the client announces:
 * <ol>
 *   <li>at most {@value #MAX_BYTES} bytes, and a JPEG, PNG or WebP signature in the first bytes;</li>
 *   <li>at most {@value #MAX_PIXELS} pixels, read from the header before decoding, so a small
 *       file claiming a huge picture cannot fill the memory;</li>
 *   <li>turned upright from the EXIF orientation that phones write instead of rotating;</li>
 *   <li>cut to the area the player framed, if any, then cropped around its center to the
 *       format's shape and shrunk to fit it (never enlarged);</li>
 *   <li>re-encoded as JPEG, which also drops every metadata the photo carried (GPS position...).</li>
 * </ol>
 */
@Component
public class ImageProcessor {

    public static final int MAX_BYTES = 5 * 1024 * 1024;
    public static final long MAX_PIXELS = 40_000_000L;
    static final float JPEG_QUALITY = 0.85f;

    /** The image as it will be stored. */
    public record ProcessedImage(byte[] content, String contentType, int width, int height) {
    }

    /** Crops around the center: the player framed nothing. */
    public ProcessedImage process(byte[] upload, ImageFormat format) {
        return process(upload, format, null);
    }

    /** @param crop the area the player framed, in the upright picture; null to crop around the center */
    public ProcessedImage process(byte[] upload, ImageFormat format, CropArea crop) {
        if (upload == null || upload.length == 0) {
            throw new InvalidImageException("The file is empty");
        }
        if (upload.length > MAX_BYTES) {
            throw new InvalidImageException("The image must be at most " + MAX_BYTES / (1024 * 1024) + " MB");
        }
        String type = detectType(upload);
        BufferedImage decoded = decode(upload, type);
        int orientation = exifOrientation(upload);

        // Cropping and shrinking happen before turning the picture upright, on fewer pixels.
        // An orientation of 5 to 8 swaps width and height, so the crop uses the swapped shape.
        boolean swaps = orientation >= 5 && orientation <= 8;
        int targetWidth = swaps ? format.height() : format.width();
        int targetHeight = swaps ? format.width() : format.height();
        BufferedImage framed = crop == null ? decoded : cut(decoded, crop.beforeOrientation(orientation));
        BufferedImage cropped = centerCrop(framed, targetWidth, targetHeight);
        BufferedImage resized = shrinkToFit(cropped, targetWidth, targetHeight);
        BufferedImage upright = applyOrientation(resized, orientation);

        byte[] jpeg = encodeJpeg(upright);
        return new ProcessedImage(jpeg, "image/jpeg", upright.getWidth(), upright.getHeight());
    }

    /** "jpeg", "png" or "webp", from the file's signature. */
    static String detectType(byte[] bytes) {
        if (startsWith(bytes, 0, 0xFF, 0xD8, 0xFF)) {
            return "jpeg";
        }
        if (startsWith(bytes, 0, 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A)) {
            return "png";
        }
        if (startsWith(bytes, 0, 'R', 'I', 'F', 'F') && startsWith(bytes, 8, 'W', 'E', 'B', 'P')) {
            return "webp";
        }
        throw new InvalidImageException("Only JPEG, PNG and WebP images are accepted");
    }

    private static boolean startsWith(byte[] bytes, int offset, int... expected) {
        if (bytes.length < offset + expected.length) {
            return false;
        }
        for (int i = 0; i < expected.length; i++) {
            if ((bytes[offset + i] & 0xFF) != expected[i]) {
                return false;
            }
        }
        return true;
    }

    private static BufferedImage decode(byte[] bytes, String type) {
        Iterator<ImageReader> readers = ImageIO.getImageReadersByFormatName(type);
        if (!readers.hasNext()) {
            throw new IllegalStateException("No image reader for " + type);
        }
        ImageReader reader = readers.next();
        try (ImageInputStream input = ImageIO.createImageInputStream(new ByteArrayInputStream(bytes))) {
            reader.setInput(input, true, true);
            long pixels = (long) reader.getWidth(0) * reader.getHeight(0);
            if (pixels > MAX_PIXELS) {
                throw new InvalidImageException("The image must be at most " + MAX_PIXELS / 1_000_000 + " megapixels");
            }
            BufferedImage image = reader.read(0);
            if (image == null) {
                throw new InvalidImageException("The image could not be read");
            }
            return image;
        } catch (IOException | RuntimeException e) {
            if (e instanceof InvalidImageException invalid) {
                throw invalid;
            }
            throw new InvalidImageException("The image could not be read");
        } finally {
            reader.dispose();
        }
    }

    /** 1 (upright) to 8, as in the EXIF standard; 1 when the file has none or it can't be read. */
    static int exifOrientation(byte[] bytes) {
        try {
            Metadata metadata = ImageMetadataReader.readMetadata(new ByteArrayInputStream(bytes));
            ExifIFD0Directory exif = metadata.getFirstDirectoryOfType(ExifIFD0Directory.class);
            if (exif == null || !exif.containsTag(ExifIFD0Directory.TAG_ORIENTATION)) {
                return 1;
            }
            int orientation = exif.getInt(ExifIFD0Directory.TAG_ORIENTATION);
            return orientation >= 1 && orientation <= 8 ? orientation : 1;
        } catch (Exception e) {
            return 1;
        }
    }

    /**
     * The area of the stored picture, in pixels. At least one pixel, and never past the edges
     * (fractions rounded by the app may end a hair outside).
     */
    static BufferedImage cut(BufferedImage image, CropArea area) {
        int width = image.getWidth();
        int height = image.getHeight();
        int left = Math.min(width - 1, (int) Math.round(area.x() * width));
        int top = Math.min(height - 1, (int) Math.round(area.y() * height));
        int cutWidth = Math.max(1, Math.min(width - left, (int) Math.round(area.width() * width)));
        int cutHeight = Math.max(1, Math.min(height - top, (int) Math.round(area.height() * height)));
        return image.getSubimage(left, top, cutWidth, cutHeight);
    }

    /** The largest centered area with the target's proportions. */
    static BufferedImage centerCrop(BufferedImage image, int targetWidth, int targetHeight) {
        int width = image.getWidth();
        int height = image.getHeight();
        // Compare width/height ratios without dividing: width * targetHeight vs height * targetWidth.
        long wide = (long) width * targetHeight;
        long tall = (long) height * targetWidth;
        int cropWidth = width;
        int cropHeight = height;
        if (wide > tall) {
            cropWidth = Math.max(1, (int) (tall / targetHeight));
        } else if (tall > wide) {
            cropHeight = Math.max(1, (int) (wide / targetWidth));
        }
        return image.getSubimage((width - cropWidth) / 2, (height - cropHeight) / 2, cropWidth, cropHeight);
    }

    /**
     * Shrinks to at most the target size, halving in steps first: one big bicubic step from a
     * 4000-pixel photo skips most source pixels and comes out grainy.
     */
    static BufferedImage shrinkToFit(BufferedImage image, int targetWidth, int targetHeight) {
        double scale = Math.min(1.0, Math.min((double) targetWidth / image.getWidth(),
                (double) targetHeight / image.getHeight()));
        int finalWidth = Math.max(1, (int) Math.round(image.getWidth() * scale));
        int finalHeight = Math.max(1, (int) Math.round(image.getHeight() * scale));

        BufferedImage current = toRgb(image);
        while (current.getWidth() / 2 >= finalWidth && current.getHeight() / 2 >= finalHeight) {
            current = draw(current, current.getWidth() / 2, current.getHeight() / 2);
        }
        if (current.getWidth() != finalWidth || current.getHeight() != finalHeight) {
            current = draw(current, finalWidth, finalHeight);
        }
        return current;
    }

    /**
     * Opaque RGB, as JPEG has no transparency: transparent areas of a PNG become white.
     * Also copies a sub-image into its own, compact buffer.
     */
    private static BufferedImage toRgb(BufferedImage image) {
        BufferedImage rgb = new BufferedImage(image.getWidth(), image.getHeight(), BufferedImage.TYPE_INT_RGB);
        Graphics2D g = rgb.createGraphics();
        g.setColor(Color.WHITE);
        g.fillRect(0, 0, rgb.getWidth(), rgb.getHeight());
        g.drawImage(image, 0, 0, null);
        g.dispose();
        return rgb;
    }

    private static BufferedImage draw(BufferedImage source, int width, int height) {
        BufferedImage target = new BufferedImage(width, height, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = target.createGraphics();
        g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BICUBIC);
        g.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);
        g.drawImage(source, 0, 0, width, height, null);
        g.dispose();
        return target;
    }

    /**
     * Applies an EXIF orientation: where each pixel of the stored picture goes so it shows
     * upright. 2 and 4 are mirrors, 3 a half turn, 6 and 8 quarter turns, 5 and 7 both.
     */
    static BufferedImage applyOrientation(BufferedImage image, int orientation) {
        if (orientation == 1) {
            return image;
        }
        int w = image.getWidth();
        int h = image.getHeight();
        boolean swaps = orientation >= 5;
        BufferedImage target = new BufferedImage(swaps ? h : w, swaps ? w : h, BufferedImage.TYPE_INT_RGB);
        for (int y = 0; y < h; y++) {
            for (int x = 0; x < w; x++) {
                int rgb = image.getRGB(x, y);
                switch (orientation) {
                    case 2 -> target.setRGB(w - 1 - x, y, rgb);
                    case 3 -> target.setRGB(w - 1 - x, h - 1 - y, rgb);
                    case 4 -> target.setRGB(x, h - 1 - y, rgb);
                    case 5 -> target.setRGB(y, x, rgb);
                    case 6 -> target.setRGB(h - 1 - y, x, rgb);
                    case 7 -> target.setRGB(h - 1 - y, w - 1 - x, rgb);
                    case 8 -> target.setRGB(y, w - 1 - x, rgb);
                    default -> target.setRGB(x, y, rgb);
                }
            }
        }
        return target;
    }

    private static byte[] encodeJpeg(BufferedImage image) {
        ImageWriter writer = ImageIO.getImageWritersByFormatName("jpeg").next();
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        try (ImageOutputStream output = ImageIO.createImageOutputStream(out)) {
            writer.setOutput(output);
            ImageWriteParam params = writer.getDefaultWriteParam();
            params.setCompressionMode(ImageWriteParam.MODE_EXPLICIT);
            params.setCompressionQuality(JPEG_QUALITY);
            writer.write(null, new IIOImage(image, null, null), params);
        } catch (IOException e) {
            throw new UncheckedIOException("Could not encode the image", e);
        } finally {
            writer.dispose();
        }
        return out.toByteArray();
    }
}
