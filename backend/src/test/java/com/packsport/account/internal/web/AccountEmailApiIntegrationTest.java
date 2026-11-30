package com.packsport.account.internal.web;

import com.jayway.jsonpath.JsonPath;
import com.packsport.TestcontainersConfiguration;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

import java.util.List;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.atLeastOnce;
import static org.mockito.Mockito.mockingDetails;
import static org.mockito.Mockito.verify;

/**
 * Email confirmation (US-01) and password reset (US-02) through the API. The SMTP
 * sender is a mock that records the emails, so the test can follow their links.
 * <p>
 * Not {@code @Transactional} on purpose: emails leave after the commit, and a test
 * transaction is rolled back, never committed. Each test uses its own email instead.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
class AccountEmailApiIntegrationTest {

    private static final String PASSWORD = "correct-horse-7";
    private static final Pattern TOKEN = Pattern.compile("\\?token=([A-Za-z0-9_-]+)");

    @Autowired
    private MockMvcTester mvc;

    @MockitoBean
    private JavaMailSender mailSender;

    @Test
    void signUpSendsAConfirmationLink() throws Exception {
        String email = uniqueEmail();

        String accessToken = read(register(email), "$.accessToken");

        SimpleMailMessage mail = lastMailTo(email);
        assertThat(mail.getSubject()).isEqualTo("Confirme ton email PackSport");
        assertThat(mail.getText()).contains("Salut Zizou", "http://localhost:8081/confirm-email?token=", "48 heures");
        assertThat(me(accessToken)).bodyJson().extractingPath("$.emailVerified").isEqualTo(false);
    }

    @Test
    void theLinkConfirmsTheEmail() throws Exception {
        String email = uniqueEmail();
        String accessToken = read(register(email), "$.accessToken");

        MvcTestResult confirmed = confirmEmail(tokenIn(lastMailTo(email)));

        assertThat(confirmed).hasStatus(HttpStatus.NO_CONTENT);
        assertThat(me(accessToken)).bodyJson().extractingPath("$.emailVerified").isEqualTo(true);
    }

    @Test
    void aConfirmationLinkWorksOnlyOnce() {
        String email = uniqueEmail();
        register(email);
        String token = tokenIn(lastMailTo(email));
        confirmEmail(token);

        assertThat(confirmEmail(token)).hasStatus(HttpStatus.BAD_REQUEST);
    }

    @Test
    void rejectsAnUnknownLink() {
        MvcTestResult result = confirmEmail("made-up-token");

        assertThat(result).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(result).bodyJson().extractingPath("$.detail").asString().contains("invalid or expired");
    }

    @Test
    void resendSendsANewLink() throws Exception {
        String email = uniqueEmail();
        String accessToken = read(register(email), "$.accessToken");

        assertThat(resend(accessToken)).hasStatus(HttpStatus.ACCEPTED);

        assertThat(mailsTo(email)).hasSize(2);
        assertThat(confirmEmail(tokenIn(lastMailTo(email)))).hasStatus(HttpStatus.NO_CONTENT);
    }

    @Test
    void usingOneLinkCancelsTheOlderOnes() throws Exception {
        String email = uniqueEmail();
        String accessToken = read(register(email), "$.accessToken");
        String first = tokenIn(lastMailTo(email));
        resend(accessToken);

        confirmEmail(tokenIn(lastMailTo(email)));

        assertThat(confirmEmail(first)).hasStatus(HttpStatus.BAD_REQUEST);
    }

    @Test
    void noNewLinkOnceTheEmailIsConfirmed() throws Exception {
        String email = uniqueEmail();
        String accessToken = read(register(email), "$.accessToken");
        confirmEmail(tokenIn(lastMailTo(email)));

        resend(accessToken);

        assertThat(mailsTo(email)).hasSize(1);
    }

    @Test
    void atMostThreeConfirmationEmailsPerHour() throws Exception {
        String email = uniqueEmail();
        String accessToken = read(register(email), "$.accessToken");
        resend(accessToken);
        resend(accessToken);

        assertThat(resend(accessToken)).hasStatus(HttpStatus.TOO_MANY_REQUESTS);
        assertThat(mailsTo(email)).hasSize(3);
    }

    @Test
    void resendRequiresAToken() {
        assertThat(mvc.post().uri("/api/auth/confirm-email/resend").exchange()).hasStatus(HttpStatus.UNAUTHORIZED);
    }

    @Test
    void forgottenPasswordSendsAResetLink() {
        String email = uniqueEmail();
        register(email);

        assertThat(requestReset(email.toUpperCase())).hasStatus(HttpStatus.ACCEPTED);

        SimpleMailMessage mail = lastMailTo(email);
        assertThat(mail.getSubject()).isEqualTo("Réinitialise ton mot de passe PackSport");
        assertThat(mail.getText()).contains("http://localhost:8081/reset-password?token=", "60 minutes");
    }

    @Test
    void unknownEmailGetsTheSameAnswerAndNoEmail() {
        String email = uniqueEmail();

        assertThat(requestReset(email)).hasStatus(HttpStatus.ACCEPTED);
        assertThat(mailsTo(email)).isEmpty();
    }

    @Test
    void resetSetsTheNewPasswordAndLogsOutEveryDevice() throws Exception {
        String email = uniqueEmail();
        String refreshToken = read(register(email), "$.refreshToken");
        requestReset(email);

        MvcTestResult reset = resetPassword(tokenIn(lastMailTo(email)), "brand-new-pass-9");

        assertThat(reset).hasStatus(HttpStatus.NO_CONTENT);
        assertThat(login(email, PASSWORD)).hasStatus(HttpStatus.UNAUTHORIZED);
        assertThat(login(email, "brand-new-pass-9")).hasStatusOk();
        assertThat(post("/api/auth/refresh", "{\"refreshToken\": \"" + refreshToken + "\"}"))
                .hasStatus(HttpStatus.UNAUTHORIZED);
    }

    @Test
    void resetAlsoConfirmsTheEmail() throws Exception {
        String email = uniqueEmail();
        register(email);
        requestReset(email);
        resetPassword(tokenIn(lastMailTo(email)), "brand-new-pass-9");

        String accessToken = read(login(email, "brand-new-pass-9"), "$.accessToken");

        assertThat(me(accessToken)).bodyJson().extractingPath("$.emailVerified").isEqualTo(true);
    }

    @Test
    void aResetLinkWorksOnlyOnce() {
        String email = uniqueEmail();
        register(email);
        requestReset(email);
        String token = tokenIn(lastMailTo(email));
        resetPassword(token, "brand-new-pass-9");

        assertThat(resetPassword(token, "another-pass-8!")).hasStatus(HttpStatus.BAD_REQUEST);
    }

    @Test
    void aWeakPasswordDoesNotUseUpTheLink() {
        String email = uniqueEmail();
        register(email);
        requestReset(email);
        String token = tokenIn(lastMailTo(email));

        MvcTestResult weak = resetPassword(token, "onlyletters");

        assertThat(weak).hasStatus(HttpStatus.BAD_REQUEST);
        assertThat(weak).bodyJson().extractingPath("$.detail").asString().contains("contain a digit");
        assertThat(resetPassword(token, "brand-new-pass-9")).hasStatus(HttpStatus.NO_CONTENT);
    }

    @Test
    void aResetLinkCannotConfirmTheEmail() {
        String email = uniqueEmail();
        register(email);
        requestReset(email);

        assertThat(confirmEmail(tokenIn(lastMailTo(email)))).hasStatus(HttpStatus.BAD_REQUEST);
    }

    @Test
    void atMostThreeResetEmailsPerHourWithoutTellingTheCaller() {
        String email = uniqueEmail();
        register(email);
        for (int i = 0; i < 4; i++) {
            assertThat(requestReset(email)).hasStatus(HttpStatus.ACCEPTED);
        }

        // 1 confirmation + 3 resets: the 4th reset request sent nothing.
        assertThat(mailsTo(email)).hasSize(4);
    }

    private MvcTestResult register(String email) {
        return post("/api/auth/register", """
                {"email": "%s", "password": "%s", "nickname": "Zizou"}
                """.formatted(email, PASSWORD));
    }

    private MvcTestResult login(String email, String password) {
        return post("/api/auth/login", "{\"email\": \"%s\", \"password\": \"%s\"}".formatted(email, password));
    }

    private MvcTestResult confirmEmail(String token) {
        return post("/api/auth/confirm-email", "{\"token\": \"" + token + "\"}");
    }

    private MvcTestResult resend(String accessToken) {
        return mvc.post().uri("/api/auth/confirm-email/resend")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + accessToken).exchange();
    }

    private MvcTestResult requestReset(String email) {
        return post("/api/auth/password-reset", "{\"email\": \"" + email + "\"}");
    }

    private MvcTestResult resetPassword(String token, String newPassword) {
        return post("/api/auth/password-reset/confirm",
                "{\"token\": \"%s\", \"newPassword\": \"%s\"}".formatted(token, newPassword));
    }

    private MvcTestResult me(String accessToken) {
        return mvc.get().uri("/api/me").header(HttpHeaders.AUTHORIZATION, "Bearer " + accessToken).exchange();
    }

    private MvcTestResult post(String uri, String body) {
        return mvc.post().uri(uri).contentType(MediaType.APPLICATION_JSON).content(body).exchange();
    }

    /** Every email the mock sender received for this address, oldest first. */
    private List<SimpleMailMessage> mailsTo(String email) {
        if (mockingDetails(mailSender).getInvocations().isEmpty()) {
            return List.of();
        }
        ArgumentCaptor<SimpleMailMessage> captor = ArgumentCaptor.forClass(SimpleMailMessage.class);
        verify(mailSender, atLeastOnce()).send(captor.capture());
        return captor.getAllValues().stream()
                .filter(mail -> mail.getTo() != null && mail.getTo()[0].equalsIgnoreCase(email))
                .toList();
    }

    private SimpleMailMessage lastMailTo(String email) {
        List<SimpleMailMessage> mails = mailsTo(email);
        assertThat(mails).as("emails sent to " + email).isNotEmpty();
        return mails.getLast();
    }

    private static String tokenIn(SimpleMailMessage mail) {
        Matcher matcher = TOKEN.matcher(mail.getText());
        assertThat(matcher.find()).as("link in the email").isTrue();
        return matcher.group(1);
    }

    private static String read(MvcTestResult result, String path) throws Exception {
        return JsonPath.read(result.getResponse().getContentAsString(), path);
    }

    private static String uniqueEmail() {
        return "player-" + UUID.randomUUID() + "@example.com";
    }
}
