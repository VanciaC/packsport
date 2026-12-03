package com.packsport.center.internal.model;

import java.text.Normalizer;
import java.util.Locale;

/**
 * What a search compares: lower case, no accents, single spaces. "Évry-Courcouronnes" and "evry"
 * meet halfway, as do "Saint-Étienne" and "st etienne"... almost: abbreviations are not expanded.
 */
public final class SearchText {

    private SearchText() {
    }

    public static String of(String... parts) {
        String joined = String.join(" ", java.util.Arrays.stream(parts)
                .filter(part -> part != null && !part.isBlank())
                .toList());
        String withoutAccents = Normalizer.normalize(joined, Normalizer.Form.NFD).replaceAll("\\p{M}", "");
        return withoutAccents.toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", " ")
                .trim();
    }
}
