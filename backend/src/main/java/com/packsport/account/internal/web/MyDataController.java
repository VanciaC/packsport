package com.packsport.account.internal.web;

import com.packsport.account.CurrentPlayer;
import com.packsport.account.internal.service.AccountService;
import com.packsport.account.internal.service.TooManyLoginAttemptsException;
import com.packsport.account.internal.service.WrongPasswordException;
import com.packsport.player.PersonalDataSection;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * US-06: the player's data rights. Download everything the app keeps about them (GDPR
 * portability), and delete the account.
 */
@RestController
class MyDataController {

    private final AccountService accounts;
    private final List<PersonalDataSection> sections;

    /** @param sections every module's part of the export, found by Spring: this module knows none of them */
    MyDataController(AccountService accounts, List<PersonalDataSection> sections) {
        this.accounts = accounts;
        this.sections = sections.stream().sorted(Comparator.comparingInt(PersonalDataSection::order)).toList();
    }

    /**
     * Everything the app keeps about the logged-in player, one key per part ({@code account},
     * {@code profile}, {@code matches}...), as a JSON file to download. The ratings received come
     * as the card shows them, never one by one: the export must not unmask an anonymous rating.
     */
    @GetMapping("/api/me/data-export")
    ResponseEntity<Map<String, Object>> export(@CurrentPlayer UUID playerId) {
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("exportedAt", Instant.now());
        sections.forEach(section -> data.put(section.name(), section.export(playerId)));
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"packsport-data.json\"")
                .body(data);
    }

    /**
     * {@code {"password": "..."}}: deletes the account at once, for good (US-06). 204; the player
     * is logged out of every device. Wrong password: 403; too many failures: 429.
     */
    @PostMapping("/api/me/deletion")
    ResponseEntity<Void> delete(@CurrentPlayer UUID playerId, @RequestBody DeletionRequest request) {
        return accounts.delete(playerId, request.password())
                ? ResponseEntity.noContent().build()
                : ResponseEntity.notFound().build();
    }

    @ExceptionHandler(WrongPasswordException.class)
    ProblemDetail handleWrongPassword(WrongPasswordException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.FORBIDDEN, ex.getMessage());
    }

    @ExceptionHandler(TooManyLoginAttemptsException.class)
    ResponseEntity<ProblemDetail> handleTooMany(TooManyLoginAttemptsException ex) {
        long seconds = Math.max(1, ex.getRetryAfter().toSeconds());
        return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                .header(HttpHeaders.RETRY_AFTER, String.valueOf(seconds))
                .body(ProblemDetail.forStatusAndDetail(HttpStatus.TOO_MANY_REQUESTS, ex.getMessage()));
    }

    record DeletionRequest(String password) {
    }
}
