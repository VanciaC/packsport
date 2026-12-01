package com.packsport.account.internal.web;

import com.packsport.TestPlayers;
import com.packsport.TestcontainersConfiguration;
import com.packsport.account.internal.service.TokenService;
import com.packsport.player.PlayerDirectory;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;
import org.springframework.transaction.annotation.Transactional;

import javax.imageio.ImageIO;
import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.Arrays;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * The profile photo end to end (US-03, #92): upload, public URL, replacement, removal. Images
 * go to a throwaway folder (TestcontainersConfiguration). Each test is rolled back.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Transactional
class MyPhotoApiIntegrationTest {

    private static final String PHOTO_URL = "^/api/images/[0-9a-f-]{36}$";

    @Autowired
    private MockMvcTester mvc;

    @Autowired
    private PlayerDirectory directory;

    @Autowired
    private TokenService tokens;

    private TestPlayers testPlayers;
    private String player;

    @BeforeEach
    void createPlayer() {
        testPlayers = new TestPlayers(directory, tokens);
        player = testPlayers.create("Zizou");
    }

    @Test
    void uploadsAPhotoServedCroppedAtAPublicUrl() throws IOException {
        MvcTestResult upload = upload(png(800, 400));

        assertThat(upload).hasStatusOk();
        String url = photoUrl(upload);
        assertThat(url).matches(PHOTO_URL);

        // No token: a web page shows it with a plain <img>.
        MvcTestResult image = mvc.get().uri(url).exchange();
        assertThat(image).hasStatusOk();
        assertThat(image).hasContentType(MediaType.IMAGE_JPEG);
        assertThat(image).headers().hasValue(HttpHeaders.CACHE_CONTROL, "max-age=31536000, public, immutable");
        BufferedImage stored = ImageIO.read(new ByteArrayInputStream(image.getResponse().getContentAsByteArray()));
        assertThat(stored.getWidth()).isEqualTo(400);
        assertThat(stored.getHeight()).isEqualTo(400);

        // The player's profile, their card and /api/me give the same URL.
        assertThat(mvc.get().uri("/api/players/{id}", player).header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(player)))
                .bodyJson().extractingPath("$.photoUrl").isEqualTo(url);
        assertThat(mvc.get().uri("/api/players/{id}/card?sportCode=FOOTBALL", player)
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(player)))
                .bodyJson().extractingPath("$.photoUrl").isEqualTo(url);
    }

    @Test
    void keepsTheAreaThePlayerFramed() throws IOException {
        // 800 x 400, left half red and right half blue; the player framed the right half.
        MvcTestResult upload = mvc.put().uri("/api/me/photo").multipart()
                .file(new MockMultipartFile("file", "me.png", "image/png", redThenBlue(800, 400)))
                .param("cropX", "0.5").param("cropY", "0").param("cropWidth", "0.5").param("cropHeight", "1")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(player))
                .exchange();

        assertThat(upload).hasStatusOk();
        MvcTestResult image = mvc.get().uri(photoUrl(upload)).exchange();
        BufferedImage stored = ImageIO.read(new ByteArrayInputStream(image.getResponse().getContentAsByteArray()));
        assertThat(stored.getWidth()).isEqualTo(400);
        Color left = new Color(stored.getRGB(5, 200));
        assertThat(left.getBlue()).isGreaterThan(200);
        assertThat(left.getRed()).isLessThan(50);
    }

    @Test
    void refusesAnIncompleteOrOutsideFraming() throws IOException {
        MvcTestResult incomplete = mvc.put().uri("/api/me/photo").multipart()
                .file(new MockMultipartFile("file", "me.png", "image/png", png(100, 100)))
                .param("cropX", "0.5")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(player))
                .exchange();
        MvcTestResult outside = mvc.put().uri("/api/me/photo").multipart()
                .file(new MockMultipartFile("file", "me.png", "image/png", png(100, 100)))
                .param("cropX", "0.8").param("cropY", "0").param("cropWidth", "0.5").param("cropHeight", "0.5")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(player))
                .exchange();

        assertThat(incomplete).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(incomplete).bodyJson().extractingPath("$.detail")
                .isEqualTo("The crop area needs cropX, cropY, cropWidth and cropHeight");
        assertThat(outside).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(outside).bodyJson().extractingPath("$.detail").isEqualTo("The crop area must lie inside the image");
    }

    @Test
    void aNewPhotoReplacesAndDeletesTheOldOne() throws IOException {
        String first = photoUrl(upload(png(100, 100)));

        String second = photoUrl(upload(png(120, 120)));

        assertThat(second).isNotEqualTo(first);
        assertThat(mvc.get().uri(first).exchange()).hasStatus(HttpStatus.NOT_FOUND);
        assertThat(mvc.get().uri(second).exchange()).hasStatusOk();
    }

    @Test
    void removesThePhoto() throws IOException {
        String url = photoUrl(upload(png(100, 100)));

        MvcTestResult removed = mvc.delete().uri("/api/me/photo")
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(player)).exchange();

        assertThat(removed).hasStatus(HttpStatus.NO_CONTENT);
        assertThat(mvc.get().uri(url).exchange()).hasStatus(HttpStatus.NOT_FOUND);
        assertThat(mvc.get().uri("/api/players/{id}", player).header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(player)))
                .bodyJson().extractingPath("$.photoUrl").isNull();
    }

    @Test
    void refusesAFileThatIsNotAnImageAndKeepsTheOldPhoto() throws IOException {
        String url = photoUrl(upload(png(100, 100)));

        MvcTestResult refused = upload("%PDF-1.7 not a photo".getBytes());

        assertThat(refused).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(refused).bodyJson().extractingPath("$.title").isEqualTo("Invalid image");
        assertThat(refused).bodyJson().extractingPath("$.detail").isEqualTo("Only JPEG, PNG and WebP images are accepted");
        assertThat(mvc.get().uri(url).exchange()).hasStatusOk();
    }

    @Test
    void refusesAnImageOverFiveMegabytes() throws IOException {
        // A real server stops it earlier with a 413 (spring.servlet.multipart): MockMvc doesn't
        // parse multipart, so this checks the media module's own limit.
        byte[] tooBig = Arrays.copyOf(png(10, 10), 5 * 1024 * 1024 + 1);

        MvcTestResult refused = upload(tooBig);

        assertThat(refused).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(refused).bodyJson().extractingPath("$.detail").isEqualTo("The image must be at most 5 MB");
    }

    @Test
    void needsALoggedInPlayer() throws IOException {
        MvcTestResult anonymous = mvc.put().uri("/api/me/photo").multipart()
                .file(new MockMultipartFile("file", "me.png", "image/png", png(10, 10))).exchange();

        assertThat(anonymous).hasStatus(HttpStatus.UNAUTHORIZED);
    }

    @Test
    void anUnknownImageIsNotFound() {
        assertThat(mvc.get().uri("/api/images/00000000-0000-0000-0000-000000000000").exchange())
                .hasStatus(HttpStatus.NOT_FOUND);
    }

    private MvcTestResult upload(byte[] content) {
        return mvc.put().uri("/api/me/photo").multipart()
                .file(new MockMultipartFile("file", "me.png", "image/png", content))
                .header(HttpHeaders.AUTHORIZATION, testPlayers.bearer(player))
                .exchange();
    }

    private static String photoUrl(MvcTestResult result) throws IOException {
        String json = result.getResponse().getContentAsString();
        return json.replaceAll(".*\"photoUrl\"\\s*:\\s*\"([^\"]+)\".*", "$1");
    }

    private static byte[] redThenBlue(int width, int height) throws IOException {
        BufferedImage image = new BufferedImage(width, height, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = image.createGraphics();
        g.setColor(Color.RED);
        g.fillRect(0, 0, width / 2, height);
        g.setColor(Color.BLUE);
        g.fillRect(width / 2, 0, width - width / 2, height);
        g.dispose();
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        ImageIO.write(image, "png", out);
        return out.toByteArray();
    }

    private static byte[] png(int width, int height) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        ImageIO.write(new BufferedImage(width, height, BufferedImage.TYPE_INT_RGB), "png", out);
        return out.toByteArray();
    }
}
