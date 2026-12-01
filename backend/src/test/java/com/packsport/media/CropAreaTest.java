package com.packsport.media;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.within;

class CropAreaTest {

    @Test
    void noValueMeansNoFraming() {
        assertThat(CropArea.of(null, null, null, null)).isNull();
    }

    @Test
    void readsTheFourValues() {
        assertThat(CropArea.of(0.1, 0.2, 0.5, 0.25)).isEqualTo(new CropArea(0.1, 0.2, 0.5, 0.25));
    }

    @Test
    void needsAllFourValues() {
        assertThatThrownBy(() -> CropArea.of(0.1, 0.2, 0.5, null))
                .isInstanceOf(InvalidImageException.class)
                .hasMessage("The crop area needs cropX, cropY, cropWidth and cropHeight");
    }

    @Test
    void staysInsideThePicture() {
        assertRefused(-0.1, 0, 0.5, 0.5);
        assertRefused(0.6, 0, 0.5, 0.5);
        assertRefused(0, 0.6, 0.5, 0.5);
        assertRefused(0, 0, 0, 0.5);
        assertRefused(0, 0, 0.5, Double.NaN);
    }

    @Test
    void toleratesTheAppsRounding() {
        assertThat(new CropArea(0.5, 0, 0.5000000001, 1).width()).isGreaterThan(0.5);
    }

    @Test
    void anUprightPictureKeepsItsArea() {
        CropArea area = new CropArea(0.1, 0.2, 0.3, 0.4);

        assertThat(area.beforeOrientation(1)).isEqualTo(area);
    }

    @Test
    void findsTheAreaInAPictureStoredOnItsSide() {
        // Orientation 6, a phone held upright: the top of the upright picture is the left of
        // the stored one, read from the bottom up.
        CropArea topHalf = new CropArea(0, 0, 1, 0.5);

        assertClose(topHalf.beforeOrientation(6), 0, 0, 0.5, 1);
        // The top left quarter of the upright picture is the bottom of that left half.
        assertClose(new CropArea(0, 0, 0.5, 0.5).beforeOrientation(6), 0, 0.5, 0.5, 0.5);
        // Turned the other way (8), it is the top of the right half.
        assertClose(new CropArea(0, 0, 0.5, 0.5).beforeOrientation(8), 0.5, 0, 0.5, 0.5);
    }

    @Test
    void findsTheAreaInAMirroredOrUpsideDownPicture() {
        CropArea leftThird = new CropArea(0, 0, 1.0 / 3, 1);

        assertClose(leftThird.beforeOrientation(2), 2.0 / 3, 0, 1.0 / 3, 1);
        assertClose(leftThird.beforeOrientation(3), 2.0 / 3, 0, 1.0 / 3, 1);
        assertClose(leftThird.beforeOrientation(4), 0, 0, 1.0 / 3, 1);
    }

    private static void assertRefused(double x, double y, double width, double height) {
        assertThatThrownBy(() -> new CropArea(x, y, width, height))
                .isInstanceOf(InvalidImageException.class)
                .hasMessage("The crop area must lie inside the image");
    }

    private static void assertClose(CropArea area, double x, double y, double width, double height) {
        assertThat(area.x()).isCloseTo(x, within(1e-9));
        assertThat(area.y()).isCloseTo(y, within(1e-9));
        assertThat(area.width()).isCloseTo(width, within(1e-9));
        assertThat(area.height()).isCloseTo(height, within(1e-9));
    }
}
