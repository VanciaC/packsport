package com.packsport.notification.internal.web;

import com.packsport.notification.internal.model.PushCategory;
import jakarta.validation.constraints.NotNull;

import java.util.Map;

/**
 * The push categories and whether each is on: every one in an answer, only those to change in a
 * PUT, e.g. {@code {"categories": {"RATINGS": false}}}.
 */
record PushPreferencesBody(@NotNull Map<PushCategory, Boolean> categories) {
}
