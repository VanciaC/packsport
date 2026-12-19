package com.packsport.notification.internal.service;

import java.util.Objects;

/**
 * What a push shows (#380): the service worker of the app displays the title and body, and opens
 * {@code url} on a tap.
 *
 * @param title the first line, e.g. "Nouvelle invitation"
 * @param body  the text under it
 * @param url   the page of the app to open, a path such as {@code /matches}; never another site
 */
public record PushMessage(String title, String body, String url) {

    public PushMessage {
        Objects.requireNonNull(title, "title");
        Objects.requireNonNull(body, "body");
        Objects.requireNonNull(url, "url");
        if (!url.startsWith("/") || url.startsWith("//")) {
            throw new IllegalArgumentException("A push opens a page of the app: a path starting with /");
        }
    }
}
