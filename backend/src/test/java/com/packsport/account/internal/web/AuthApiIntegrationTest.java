package com.packsport.account.internal.web;

import com.jayway.jsonpath.JsonPath;
import com.packsport.TestcontainersConfiguration;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * The whole authentication flow through the API (#15): sign-up, login, refresh, logout.
 * Each test uses its own email, since the login limiter lives for the whole context.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Transactional
class AuthApiIntegrationTest {

    private static final String PASSWORD = "correct-horse-7";

    @Autowired
    private MockMvcTester mvc;

    @Test
    void signUpLogsThePlayerIn() throws Exception {
        String email = uniqueEmail();

        MvcTestResult result = register(email, PASSWORD, "Zizou", "Zinedine Zidane");

        assertThat(result).hasStatus(HttpStatus.CREATED);
        assertThat(result).bodyJson().extractingPath("$.tokenType").isEqualTo("Bearer");
        assertThat(result).bodyJson().extractingPath("$.expiresIn").isEqualTo(900);
        assertThat(result).bodyJson().extractingPath("$.player.handle").asString().matches("Zizou#[A-Z0-9]{3}");

        MvcTestResult me = me(read(result, "$.accessToken"));
        assertThat(me).hasStatusOk();
        assertThat(me).bodyJson().extractingPath("$.email").isEqualTo(email.toLowerCase());
        assertThat(me).bodyJson().extractingPath("$.nickname").isEqualTo("Zizou");
        assertThat(me).bodyJson().extractingPath("$.fullName").isEqualTo("Zinedine Zidane");
        assertThat(me).bodyJson().extractingPath("$.playerId").isEqualTo(read(result, "$.player.id"));
    }

    @Test
    void realNameAloneIsEnough() {
        MvcTestResult result = register(uniqueEmail(), PASSWORD, null, "Karim Benali");

        assertThat(result).hasStatus(HttpStatus.CREATED);
        assertThat(result).bodyJson().extractingPath("$.player.handle").asString().matches("Karim Benali#[A-Z0-9]{3}");
    }

    @Test
    void nicknameOrNameIsRequired() {
        MvcTestResult result = register(uniqueEmail(), PASSWORD, " ", null);

        assertThat(result).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(result).bodyJson().extractingPath("$.detail").asString().contains("nickname or a name");
    }

    @Test
    void twoPlayersMayPickTheSameNickname() throws Exception {
        String first = read(register(uniqueEmail(), PASSWORD, "Zizou", null), "$.player.handle");
        String second = read(register(uniqueEmail(), PASSWORD, "Zizou", null), "$.player.handle");

        assertThat(first).startsWith("Zizou#");
        assertThat(second).startsWith("Zizou#").isNotEqualTo(first);
    }

    @Test
    void emailIsUniqueWhateverTheCase() {
        String email = uniqueEmail();
        register(email, PASSWORD, "Zizou", null);

        MvcTestResult again = register(email.toUpperCase(), PASSWORD, "Ronnie", null);

        assertThat(again).hasStatus(HttpStatus.CONFLICT);
    }

    @Test
    void rejectsShortPassword() {
        assertThat(register(uniqueEmail(), "short", "Zizou", null)).hasStatus(HttpStatus.BAD_REQUEST);
    }

    @Test
    void rejectsPasswordWithoutDigitOrSpecialCharacter() {
        MvcTestResult result = register(uniqueEmail(), "onlyletters", "Zizou", null);

        assertThat(result).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(result).bodyJson().extractingPath("$.detail").asString()
                .isEqualTo("Password must contain a digit, contain a special character");
    }

    @Test
    void rejectsInvalidEmail() {
        assertThat(register("not-an-email", PASSWORD, "Zizou", null)).hasStatus(HttpStatus.BAD_REQUEST);
    }

    @Test
    void logsInWithEmailAndPassword() throws Exception {
        String email = uniqueEmail();
        register(email, PASSWORD, "Zizou", null);

        MvcTestResult result = login("  " + email.toUpperCase() + " ", PASSWORD);

        assertThat(result).hasStatusOk();
        assertThat(me(read(result, "$.accessToken"))).hasStatusOk();
    }

    @Test
    void wrongPasswordAndUnknownEmailGiveTheSameAnswer() {
        String email = uniqueEmail();
        register(email, PASSWORD, "Zizou", null);

        MvcTestResult wrongPassword = login(email, "wrong-password-1");
        MvcTestResult unknownEmail = login(uniqueEmail(), PASSWORD);

        assertThat(wrongPassword).hasStatus(HttpStatus.UNAUTHORIZED);
        assertThat(unknownEmail).hasStatus(HttpStatus.UNAUTHORIZED);
        assertThat(wrongPassword).bodyJson().extractingPath("$.detail").isEqualTo("Wrong email or password");
        assertThat(unknownEmail).bodyJson().extractingPath("$.detail").isEqualTo("Wrong email or password");
    }

    @Test
    void blocksAnEmailAfterFiveFailedLogins() {
        String email = uniqueEmail();
        register(email, PASSWORD, "Zizou", null);
        for (int i = 0; i < 5; i++) {
            assertThat(login(email, "wrong-password-1")).hasStatus(HttpStatus.UNAUTHORIZED);
        }

        // Even the right password is refused while the email is blocked.
        MvcTestResult blocked = login(email, PASSWORD);

        assertThat(blocked).hasStatus(HttpStatus.TOO_MANY_REQUESTS);
        assertThat(blocked.getResponse().getHeader(HttpHeaders.RETRY_AFTER)).isNotBlank();
    }

    @Test
    void refreshGivesANewPair() throws Exception {
        MvcTestResult signUp = register(uniqueEmail(), PASSWORD, "Zizou", null);

        MvcTestResult refreshed = refresh(read(signUp, "$.refreshToken"));

        assertThat(refreshed).hasStatusOk();
        assertThat(read(refreshed, "$.refreshToken")).isNotEqualTo(read(signUp, "$.refreshToken"));
        assertThat(me(read(refreshed, "$.accessToken"))).hasStatusOk();
    }

    @Test
    void aRefreshTokenWorksOnlyOnce() throws Exception {
        String refreshToken = read(register(uniqueEmail(), PASSWORD, "Zizou", null), "$.refreshToken");
        refresh(refreshToken);

        assertThat(refresh(refreshToken)).hasStatus(HttpStatus.UNAUTHORIZED);
    }

    @Test
    void reusingAnOldRefreshTokenClosesTheSession() throws Exception {
        String stolen = read(register(uniqueEmail(), PASSWORD, "Zizou", null), "$.refreshToken");
        String current = read(refresh(stolen), "$.refreshToken");

        // Someone replays the old token: we can't tell who is the real player, so both copies die.
        refresh(stolen);

        assertThat(refresh(current)).hasStatus(HttpStatus.UNAUTHORIZED);
    }

    @Test
    void logoutClosesTheSession() throws Exception {
        String refreshToken = read(register(uniqueEmail(), PASSWORD, "Zizou", null), "$.refreshToken");

        assertThat(post("/api/auth/logout", "{\"refreshToken\": \"" + refreshToken + "\"}"))
                .hasStatus(HttpStatus.NO_CONTENT);
        assertThat(refresh(refreshToken)).hasStatus(HttpStatus.UNAUTHORIZED);
    }

    @Test
    void unknownRefreshTokenIsRejected() {
        assertThat(refresh("made-up-token")).hasStatus(HttpStatus.UNAUTHORIZED);
    }

    @Test
    void meRequiresAToken() {
        assertThat(mvc.get().uri("/api/me").exchange()).hasStatus(HttpStatus.UNAUTHORIZED);
    }

    @Test
    void healthIsPublic() {
        assertThat(mvc.get().uri("/actuator/health").exchange()).hasStatusOk();
    }

    private MvcTestResult register(String email, String password, String nickname, String fullName) {
        return post("/api/auth/register", """
                {"email": "%s", "password": "%s", "nickname": %s, "fullName": %s}
                """.formatted(email, password, jsonOrNull(nickname), jsonOrNull(fullName)));
    }

    private MvcTestResult login(String email, String password) {
        return post("/api/auth/login", "{\"email\": \"%s\", \"password\": \"%s\"}".formatted(email, password));
    }

    private MvcTestResult refresh(String refreshToken) {
        return post("/api/auth/refresh", "{\"refreshToken\": \"" + refreshToken + "\"}");
    }

    private MvcTestResult me(String accessToken) {
        return mvc.get().uri("/api/me").header(HttpHeaders.AUTHORIZATION, "Bearer " + accessToken).exchange();
    }

    private MvcTestResult post(String uri, String body) {
        return mvc.post().uri(uri).contentType(MediaType.APPLICATION_JSON).content(body).exchange();
    }

    private static String read(MvcTestResult result, String path) throws Exception {
        return JsonPath.read(result.getResponse().getContentAsString(), path);
    }

    private static String uniqueEmail() {
        return "player-" + UUID.randomUUID() + "@Example.com";
    }

    private static String jsonOrNull(String value) {
        return value == null ? "null" : "\"" + value + "\"";
    }
}
