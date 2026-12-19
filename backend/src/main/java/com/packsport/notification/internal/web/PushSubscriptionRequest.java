package com.packsport.notification.internal.web;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

/**
 * The browser's subscription, as {@code PushSubscription.toJSON()} gives it: the app sends it as
 * is ({@code expirationTime} is ignored).
 */
record PushSubscriptionRequest(@NotBlank String endpoint, @NotNull @Valid Keys keys) {

    /** Both base64url: the browser's P-256 public key and its 16-byte auth secret. */
    record Keys(@NotBlank String p256dh, @NotBlank String auth) {
    }
}
