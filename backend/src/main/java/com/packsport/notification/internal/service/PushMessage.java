package com.packsport.notification.internal.service;

import com.fasterxml.jackson.annotation.JsonInclude;

import java.util.Objects;

/**
 * What a push shows (#380): the service worker of the app displays the title and body, and opens
 * {@code url} on a tap.
 *
 * @param title the first line, e.g. "Nouvelle invitation"
 * @param body  the text under it
 * @param url   the page of the app to open, a path such as {@code /matches}; never another site
 * @param tag   #382: pushes with the same tag replace each other on the device instead of piling
 *              up, e.g. three invitations in a row show as one; null for none
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record PushMessage(String title, String body, String url, String tag) {

    public PushMessage {
        Objects.requireNonNull(title, "title");
        Objects.requireNonNull(body, "body");
        Objects.requireNonNull(url, "url");
        if (!url.startsWith("/") || url.startsWith("//")) {
            throw new IllegalArgumentException("A push opens a page of the app: a path starting with /");
        }
    }

    public PushMessage(String title, String body, String url) {
        this(title, body, url, null);
    }
}
