package com.packsport.notification.internal.web;

import com.packsport.account.CurrentPlayer;
import com.packsport.notification.internal.service.NewsDoneService;
import com.packsport.notification.internal.service.PushDispatcher;
import com.packsport.notification.internal.service.PushSubscriptionService;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

/**
 * #380: the devices of the logged-in player that receive pushes, and the categories they want.
 * The app (#381) asks for the public key, subscribes the browser with it, then registers here
 * what the browser gave. #394: the news rows marked done, which the periodic push skips too.
 */
@RestController
class MyPushController {

    private final PushSubscriptionService pushes;
    private final PushDispatcher dispatcher;
    private final NewsDoneService newsDone;

    MyPushController(PushSubscriptionService pushes, PushDispatcher dispatcher, NewsDoneService newsDone) {
        this.pushes = pushes;
        this.dispatcher = dispatcher;
        this.newsDone = newsDone;
    }

    /** The server's VAPID public key, for {@code pushManager.subscribe}; 404 when it sends no push. */
    @GetMapping("/api/push/public-key")
    ResponseEntity<PublicKeyResponse> publicKey() {
        return ResponseEntity.of(pushes.publicKey().map(PublicKeyResponse::new));
    }

    /**
     * Registers the current device, or refreshes it (sent again at each start of the app). 204;
     * 400 if the endpoint is not a known push service or a key is invalid.
     */
    @PostMapping("/api/me/push-subscriptions")
    ResponseEntity<Void> register(@CurrentPlayer UUID playerId, @Valid @RequestBody PushSubscriptionRequest body,
            @RequestHeader(value = HttpHeaders.USER_AGENT, required = false) String userAgent) {
        pushes.register(playerId, body.endpoint(), body.keys().p256dh(), body.keys().auth(), userAgent);
        return ResponseEntity.noContent().build();
    }

    /** Forgets the device with this endpoint (pushes turned off, logout). 204, also if unknown. */
    @DeleteMapping("/api/me/push-subscriptions")
    ResponseEntity<Void> unregister(@CurrentPlayer UUID playerId, @RequestParam String endpoint) {
        pushes.unregister(playerId, endpoint);
        return ResponseEntity.noContent().build();
    }

    /** Every category with whether it is on; all on for a player who never changed them. */
    @GetMapping("/api/me/push-preferences")
    PushPreferencesBody preferences(@CurrentPlayer UUID playerId) {
        return new PushPreferencesBody(pushes.preferences(playerId));
    }

    /** Turns the categories given on or off, and answers with all of them. */
    @PutMapping("/api/me/push-preferences")
    PushPreferencesBody updatePreferences(@CurrentPlayer UUID playerId, @Valid @RequestBody PushPreferencesBody body) {
        return new PushPreferencesBody(pushes.updatePreferences(playerId, body.categories()));
    }

    /**
     * Sends a test push to every device of the player, whatever the categories: how many took it
     * (0: none registered, or all refused). 404 when the server sends no push.
     */
    @PostMapping("/api/me/push-test")
    ResponseEntity<PushTestResponse> test(@CurrentPlayer UUID playerId) {
        if (!dispatcher.enabled()) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(new PushTestResponse(dispatcher.sendTest(playerId)));
    }

    /** #394: the keys of the news rows the player marked done, read by every panel and count. */
    @GetMapping("/api/me/news/done")
    NewsDoneResponse newsDone(@CurrentPlayer UUID playerId) {
        return new NewsDoneResponse(newsDone.doneKeys(playerId));
    }

    /**
     * #394: "Marquer comme fait" on a row that can wait: it leaves the panels and no reminder is
     * pushed for it. 204, also when already marked; 400 for a key no row has.
     */
    @PostMapping("/api/me/news/done")
    ResponseEntity<Void> markNewsDone(@CurrentPlayer UUID playerId, @RequestBody NewsDoneRequest body) {
        newsDone.markDone(playerId, body.key());
        return ResponseEntity.noContent().build();
    }

    @ExceptionHandler(IllegalArgumentException.class)
    ProblemDetail handleInvalid(IllegalArgumentException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, ex.getMessage());
    }

    record PublicKeyResponse(String publicKey) {
    }

    /** @param keys e.g. {@code rate:<match id>}, {@code declarations:<match id>:<epoch millis>} */
    record NewsDoneResponse(List<String> keys) {
    }

    record NewsDoneRequest(String key) {
    }

    /** @param devices how many devices took the push */
    record PushTestResponse(int devices) {
    }
}
