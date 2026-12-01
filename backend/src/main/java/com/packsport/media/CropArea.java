package com.packsport.media;

/**
 * The part of an upload the player framed (US-03), as fractions of the picture as it shows
 * upright: {@code x} and {@code width} of its width, {@code y} and {@code height} of its height.
 * Fractions rather than pixels: the app knows the picture's shape, not always the exact size
 * the API decodes, and a phone may report it before or after turning it upright.
 *
 * @throws InvalidImageException if the area is empty or goes out of the picture
 */
public record CropArea(double x, double y, double width, double height) {

    /** Tolerance for rounding in the app: an area may end at 1.0000001. */
    private static final double SLACK = 1e-6;

    public CropArea {
        boolean finite = Double.isFinite(x) && Double.isFinite(y) && Double.isFinite(width)
                && Double.isFinite(height);
        if (!finite || x < 0 || y < 0 || width <= 0 || height <= 0
                || x + width > 1 + SLACK || y + height > 1 + SLACK) {
            throw new InvalidImageException("The crop area must lie inside the image");
        }
    }

    /**
     * The area from the request's four optional values: null when none is given (the API then
     * crops around the center).
     *
     * @throws InvalidImageException if only some are given
     */
    public static CropArea of(Double x, Double y, Double width, Double height) {
        if (x == null && y == null && width == null && height == null) {
            return null;
        }
        if (x == null || y == null || width == null || height == null) {
            throw new InvalidImageException("The crop area needs cropX, cropY, cropWidth and cropHeight");
        }
        return new CropArea(x, y, width, height);
    }

    /**
     * The same area in the picture as stored, before the EXIF orientation turns it upright:
     * orientation 6 (a phone held upright) stores the picture lying on its side, so the top of
     * the upright picture is the right of the stored one. 1 to 8 as in the EXIF standard.
     */
    public CropArea beforeOrientation(int orientation) {
        if (orientation < 2 || orientation > 8) {
            return this;
        }
        // Map both corners from upright (u, v) back to stored (s, t) coordinates, then take
        // the box around them: a mirror or a turn can swap which corner is the top left.
        double[] a = stored(x, y, orientation);
        double[] b = stored(x + width, y + height, orientation);
        double left = Math.min(a[0], b[0]);
        double top = Math.min(a[1], b[1]);
        return new CropArea(clamp(left), clamp(top), Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
    }

    /** The inverse of ImageProcessor.applyOrientation, in fractions. */
    private static double[] stored(double u, double v, int orientation) {
        return switch (orientation) {
            case 2 -> new double[] {1 - u, v};
            case 3 -> new double[] {1 - u, 1 - v};
            case 4 -> new double[] {u, 1 - v};
            case 5 -> new double[] {v, u};
            case 6 -> new double[] {v, 1 - u};
            case 7 -> new double[] {1 - v, 1 - u};
            case 8 -> new double[] {1 - v, u};
            default -> new double[] {u, v};
        };
    }

    private static double clamp(double value) {
        return Math.max(0, Math.min(1, value));
    }
}
