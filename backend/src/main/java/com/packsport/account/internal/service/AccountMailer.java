package com.packsport.account.internal.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Component;
import org.springframework.web.util.UriComponentsBuilder;

/**
 * Writes and sends the account emails (US-01, US-02). The text is in French, like the apps.
 * <p>
 * Without an SMTP server configured ({@code spring.mail.host}), the email is written to the
 * log instead, so tests and {@code make api-fresh} run without one. A failed sending is
 * logged and never breaks the request: the player can ask for a new email.
 */
@Component
public class AccountMailer {

    private static final Logger log = LoggerFactory.getLogger(AccountMailer.class);

    private final ObjectProvider<JavaMailSender> mailSender;
    private final String from;
    private final String appBaseUrl;

    public AccountMailer(
            ObjectProvider<JavaMailSender> mailSender,
            @Value("${packsport.mail.from}") String from,
            @Value("${packsport.app-base-url}") String appBaseUrl) {
        this.mailSender = mailSender;
        this.from = from;
        this.appBaseUrl = appBaseUrl;
    }

    public void sendEmailConfirmation(String to, String displayName, String token, long validHours) {
        send(to, "Confirme ton email PackSport", """
                Salut %s,

                Bienvenue sur PackSport ! Confirme ton adresse email en ouvrant ce lien :
                %s

                Le lien est valable %d heures. Si tu n'as pas créé de compte, ignore cet email.

                L'équipe PackSport
                """.formatted(displayName, link("/confirm-email", token), validHours));
    }

    public void sendPasswordReset(String to, String displayName, String token, long validMinutes) {
        send(to, "Réinitialise ton mot de passe PackSport", """
                Salut %s,

                Pour choisir un nouveau mot de passe, ouvre ce lien :
                %s

                Le lien est valable %d minutes et ne sert qu'une fois. Une fois le mot de passe
                changé, tu seras déconnecté de tous tes appareils.

                Si tu n'as rien demandé, ignore cet email : ton mot de passe ne change pas.

                L'équipe PackSport
                """.formatted(displayName, link("/reset-password", token), validMinutes));
    }

    private String link(String path, String token) {
        return UriComponentsBuilder.fromUriString(appBaseUrl).path(path).queryParam("token", token).toUriString();
    }

    private void send(String to, String subject, String text) {
        JavaMailSender sender = mailSender.getIfAvailable();
        if (sender == null) {
            log.info("No SMTP server configured, email not sent. To: {}, subject: {}\n{}", to, subject, text);
            return;
        }
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(from);
        message.setTo(to);
        message.setSubject(subject);
        message.setText(text);
        try {
            sender.send(message);
        } catch (MailException e) {
            log.warn("Could not send \"{}\" to {}: {}", subject, to, e.getMessage());
        }
    }
}
