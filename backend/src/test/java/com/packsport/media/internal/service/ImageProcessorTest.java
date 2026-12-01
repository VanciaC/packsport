package com.packsport.media.internal.service;

import com.packsport.media.CropArea;
import com.packsport.media.ImageFormat;
import com.packsport.media.InvalidImageException;
import org.junit.jupiter.api.Test;

import javax.imageio.ImageIO;
import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.ByteBuffer;
import java.util.Arrays;
import java.util.Base64;
import java.util.zip.CRC32;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ImageProcessorTest {

    private final ImageProcessor processor = new ImageProcessor();

    @Test
    void cropsAWidePhotoToACenteredSquareAndShrinksItToTheFormat() throws IOException {
        // 1600 x 800: left quarter red, middle blue, right quarter green. The centered square
        // keeps the blue middle only.
        BufferedImage wide = new BufferedImage(1600, 800, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = wide.createGraphics();
        g.setColor(Color.RED);
        g.fillRect(0, 0, 400, 800);
        g.setColor(Color.BLUE);
        g.fillRect(400, 0, 800, 800);
        g.setColor(Color.GREEN);
        g.fillRect(1200, 0, 400, 800);
        g.dispose();

        ImageProcessor.ProcessedImage result = processor.process(png(wide), ImageFormat.PROFILE_PHOTO);

        assertThat(result.contentType()).isEqualTo("image/jpeg");
        assertThat(result.width()).isEqualTo(512);
        assertThat(result.height()).isEqualTo(512);
        BufferedImage stored = read(result.content());
        assertThat(stored.getWidth()).isEqualTo(512);
        assertThat(stored.getHeight()).isEqualTo(512);
        assertThat(isBlue(stored.getRGB(5, 256))).isTrue();
        assertThat(isBlue(stored.getRGB(506, 256))).isTrue();
    }

    @Test
    void neverEnlargesASmallImage() {
        ImageProcessor.ProcessedImage result =
                processor.process(png(filled(100, 60, Color.ORANGE)), ImageFormat.PROFILE_PHOTO);

        assertThat(result.width()).isEqualTo(60);
        assertThat(result.height()).isEqualTo(60);
    }

    @Test
    void turnsASidewaysPhonePhotoUpright() throws IOException {
        // As a phone stores a portrait photo: landscape pixels, plus "rotate 90 degrees clockwise"
        // (EXIF orientation 6). Left half red, right half blue: upright, red is on top.
        byte[] sideways = withExifOrientation(jpeg(halves(200, 100)), 6);

        ImageProcessor.ProcessedImage result = processor.process(sideways, ImageFormat.PROFILE_PHOTO);

        BufferedImage stored = read(result.content());
        assertThat(isRed(stored.getRGB(50, 10))).isTrue();
        assertThat(isBlue(stored.getRGB(50, 90))).isTrue();
        // Re-encoded: the orientation (and any other metadata, such as GPS) is gone.
        assertThat(ImageProcessor.exifOrientation(result.content())).isEqualTo(1);
    }

    @Test
    void keepsTheAreaThePlayerFramed() throws IOException {
        // Left half red, right half blue: around the center, the square would show both. The
        // player framed the right half.
        CropArea rightHalf = new CropArea(0.5, 0, 0.5, 1);

        ImageProcessor.ProcessedImage result =
                processor.process(png(halves(1600, 800)), ImageFormat.PROFILE_PHOTO, rightHalf);

        BufferedImage stored = read(result.content());
        assertThat(result.width()).isEqualTo(512);
        assertThat(isBlue(stored.getRGB(5, 256))).isTrue();
        assertThat(isBlue(stored.getRGB(506, 256))).isTrue();
    }

    @Test
    void framesASidewaysPhotoAsThePlayerSawIt() throws IOException {
        // Stored on its side (orientation 6): upright, red is on top and blue below. The player
        // framed the bottom square of the upright picture, so only blue is left.
        byte[] sideways = withExifOrientation(jpeg(halves(200, 100)), 6);

        ImageProcessor.ProcessedImage result =
                processor.process(sideways, ImageFormat.PROFILE_PHOTO, new CropArea(0, 0.5, 1, 0.5));

        BufferedImage stored = read(result.content());
        assertThat(result.width()).isEqualTo(100);
        assertThat(result.height()).isEqualTo(100);
        assertThat(isBlue(stored.getRGB(10, 10))).isTrue();
        assertThat(isBlue(stored.getRGB(90, 90))).isTrue();
    }

    @Test
    void cropsAFramedRectangleToASquareAroundItsCenter() throws IOException {
        // The app sends a square, but a rectangle still comes out square. 300 x 100, red then
        // blue from x = 150: the player framed x = 75 to 225, whose centered square (100 to 200)
        // shows red then blue.
        ImageProcessor.ProcessedImage result =
                processor.process(png(halves(300, 100)), ImageFormat.PROFILE_PHOTO, new CropArea(0.25, 0, 0.5, 1));

        BufferedImage stored = read(result.content());
        assertThat(result.width()).isEqualTo(100);
        assertThat(isRed(stored.getRGB(10, 50))).isTrue();
        assertThat(isBlue(stored.getRGB(90, 50))).isTrue();
    }

    @Test
    void leavesAPhotoWithoutOrientationAsItIs() throws IOException {
        ImageProcessor.ProcessedImage result = processor.process(jpeg(halves(200, 100)), ImageFormat.PROFILE_PHOTO);

        BufferedImage stored = read(result.content());
        assertThat(isRed(stored.getRGB(10, 50))).isTrue();
        assertThat(isBlue(stored.getRGB(90, 50))).isTrue();
    }

    @Test
    void readsTheEightExifOrientations() {
        // A 2 x 1 picture, red then blue: where the red pixel lands for each orientation.
        BufferedImage source = new BufferedImage(2, 1, BufferedImage.TYPE_INT_RGB);
        source.setRGB(0, 0, Color.RED.getRGB());
        source.setRGB(1, 0, Color.BLUE.getRGB());

        assertThat(redAt(ImageProcessor.applyOrientation(source, 1))).isEqualTo("0,0 of 2x1");
        assertThat(redAt(ImageProcessor.applyOrientation(source, 2))).isEqualTo("1,0 of 2x1");
        assertThat(redAt(ImageProcessor.applyOrientation(source, 3))).isEqualTo("1,0 of 2x1");
        assertThat(redAt(ImageProcessor.applyOrientation(source, 4))).isEqualTo("0,0 of 2x1");
        assertThat(redAt(ImageProcessor.applyOrientation(source, 5))).isEqualTo("0,0 of 1x2");
        assertThat(redAt(ImageProcessor.applyOrientation(source, 6))).isEqualTo("0,0 of 1x2");
        assertThat(redAt(ImageProcessor.applyOrientation(source, 7))).isEqualTo("0,1 of 1x2");
        assertThat(redAt(ImageProcessor.applyOrientation(source, 8))).isEqualTo("0,1 of 1x2");
    }

    @Test
    void fillsTransparentAreasWithWhite() throws IOException {
        BufferedImage transparent = new BufferedImage(20, 20, BufferedImage.TYPE_INT_ARGB);

        ImageProcessor.ProcessedImage result = processor.process(png(transparent), ImageFormat.PROFILE_PHOTO);

        Color pixel = new Color(read(result.content()).getRGB(10, 10));
        assertThat(pixel.getRed()).isGreaterThan(245);
        assertThat(pixel.getGreen()).isGreaterThan(245);
        assertThat(pixel.getBlue()).isGreaterThan(245);
    }

    @Test
    void acceptsWebP() {
        // The smallest lossy WebP: one pixel.
        byte[] webp = Base64.getDecoder().decode("UklGRiQAAABXRUJQVlA4IBgAAAAwAQCdASoBAAEAAwA0JaQAA3AA/vuUAAA=");

        ImageProcessor.ProcessedImage result = processor.process(webp, ImageFormat.PROFILE_PHOTO);

        assertThat(result.width()).isEqualTo(1);
        assertThat(result.contentType()).isEqualTo("image/jpeg");
    }

    @Test
    void refusesWhatIsNotAJpegPngOrWebp() {
        assertRefused("hello".getBytes(), "Only JPEG, PNG and WebP images are accepted");
        assertRefused("GIF89a\u0001\u0000\u0001\u0000".getBytes(), "Only JPEG, PNG and WebP images are accepted");
        // A PDF renamed photo.jpg: the name and the announced type are never trusted.
        assertRefused("%PDF-1.7".getBytes(), "Only JPEG, PNG and WebP images are accepted");
    }

    @Test
    void refusesAnEmptyFile() {
        assertRefused(new byte[0], "The file is empty");
    }

    @Test
    void refusesAFileOverFiveMegabytes() {
        byte[] big = Arrays.copyOf(png(filled(1, 1, Color.WHITE)), ImageProcessor.MAX_BYTES + 1);

        assertRefused(big, "The image must be at most 5 MB");
    }

    @Test
    void refusesABrokenImage() {
        byte[] png = png(filled(10, 10, Color.WHITE));

        assertRefused(Arrays.copyOf(png, 30), "The image could not be read");
    }

    @Test
    void refusesAHugePictureBeforeDecodingIt() {
        // A few bytes claiming 10,000 x 10,000 pixels: decoding it would take 400 MB of memory.
        byte[] bomb = withPngSize(png(filled(1, 1, Color.WHITE)), 10_000, 10_000);

        assertRefused(bomb, "The image must be at most 40 megapixels");
    }

    private void assertRefused(byte[] upload, String message) {
        assertThatThrownBy(() -> processor.process(upload, ImageFormat.PROFILE_PHOTO))
                .isInstanceOf(InvalidImageException.class)
                .hasMessage(message);
    }

    private static BufferedImage filled(int width, int height, Color color) {
        BufferedImage image = new BufferedImage(width, height, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = image.createGraphics();
        g.setColor(color);
        g.fillRect(0, 0, width, height);
        g.dispose();
        return image;
    }

    /** Left half red, right half blue. */
    private static BufferedImage halves(int width, int height) {
        BufferedImage image = filled(width, height, Color.BLUE);
        Graphics2D g = image.createGraphics();
        g.setColor(Color.RED);
        g.fillRect(0, 0, width / 2, height);
        g.dispose();
        return image;
    }

    private static byte[] png(BufferedImage image) {
        return encode(image, "png");
    }

    private static byte[] jpeg(BufferedImage image) {
        return encode(image, "jpeg");
    }

    private static byte[] encode(BufferedImage image, String format) {
        try {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            ImageIO.write(image, format, out);
            return out.toByteArray();
        } catch (IOException e) {
            throw new IllegalStateException(e);
        }
    }

    private static BufferedImage read(byte[] bytes) throws IOException {
        return ImageIO.read(new ByteArrayInputStream(bytes));
    }

    /**
     * Inserts an EXIF block (APP1) right after the JPEG's first marker, holding only the
     * orientation tag: what a phone camera writes.
     */
    private static byte[] withExifOrientation(byte[] jpeg, int orientation) {
        ByteBuffer tiff = ByteBuffer.allocate(26).order(java.nio.ByteOrder.LITTLE_ENDIAN);
        tiff.put((byte) 'I').put((byte) 'I').putShort((short) 42).putInt(8); // header, first IFD at 8
        tiff.putShort((short) 1); // one entry
        tiff.putShort((short) 0x0112).putShort((short) 3).putInt(1).putShort((short) orientation).putShort((short) 0);
        tiff.putInt(0); // no next IFD
        byte[] exifHeader = {'E', 'x', 'i', 'f', 0, 0};
        int length = 2 + exifHeader.length + tiff.capacity();

        ByteArrayOutputStream out = new ByteArrayOutputStream();
        out.write(jpeg, 0, 2); // SOI
        out.write(0xFF);
        out.write(0xE1);
        out.write(length >> 8);
        out.write(length & 0xFF);
        out.writeBytes(exifHeader);
        out.writeBytes(tiff.array());
        out.write(jpeg, 2, jpeg.length - 2);
        return out.toByteArray();
    }

    /** Rewrites the size in the PNG header (IHDR) and its checksum, leaving the pixels as they are. */
    private static byte[] withPngSize(byte[] png, int width, int height) {
        byte[] patched = png.clone();
        ByteBuffer buffer = ByteBuffer.wrap(patched);
        buffer.putInt(16, width).putInt(20, height);
        CRC32 crc = new CRC32();
        crc.update(patched, 12, 17); // chunk type "IHDR" + its 13 data bytes
        buffer.putInt(29, (int) crc.getValue());
        return patched;
    }

    private static boolean isRed(int rgb) {
        Color c = new Color(rgb);
        return c.getRed() > 200 && c.getBlue() < 80;
    }

    private static boolean isBlue(int rgb) {
        Color c = new Color(rgb);
        return c.getBlue() > 200 && c.getRed() < 80;
    }

    private static String redAt(BufferedImage image) {
        for (int y = 0; y < image.getHeight(); y++) {
            for (int x = 0; x < image.getWidth(); x++) {
                if (image.getRGB(x, y) == Color.RED.getRGB()) {
                    return x + "," + y + " of " + image.getWidth() + "x" + image.getHeight();
                }
            }
        }
        return "none";
    }
}
