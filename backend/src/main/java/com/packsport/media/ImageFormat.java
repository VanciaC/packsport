package com.packsport.media;

/**
 * What an image is for, which sets the shape it is cropped to. The stored image is at most
 * {@code width} x {@code height}: a smaller upload keeps its size, never blown up.
 */
public enum ImageFormat {

    /** US-03: square, for the round avatar and the card. */
    PROFILE_PHOTO(512, 512),

    /** US-07 (#175): a team's crest, square, shown in a rounded square. */
    TEAM_CREST(512, 512);

    private final int width;
    private final int height;

    ImageFormat(int width, int height) {
        this.width = width;
        this.height = height;
    }

    public int width() {
        return width;
    }

    public int height() {
        return height;
    }
}
