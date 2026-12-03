package com.packsport.center.internal.service;

import com.packsport.center.internal.model.Center;
import com.packsport.center.internal.model.SearchText;
import com.packsport.center.internal.repository.CenterRepository;
import org.springframework.data.domain.Limit;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Arrays;
import java.util.List;

/**
 * Finds centers by name, postal code or city (#89), for the list a match's center is picked from.
 * Accents and case are ignored, every word must match: "urban toulouse", "soccer 31".
 */
@Service
@Transactional(readOnly = true)
public class CenterSearch {

    /** Below this, a search would list half of France. */
    static final int MIN_LENGTH = 2;
    static final int MAX_RESULTS = 20;

    private final CenterRepository centers;

    CenterSearch(CenterRepository centers) {
        this.centers = centers;
    }

    public List<Center> search(String query) {
        String text = SearchText.of(query == null ? "" : query);
        if (text.length() < MIN_LENGTH) {
            return List.of();
        }
        List<String> words = Arrays.asList(text.split(" "));
        // The two longest words narrow the most; a third one is rare ("urban soccer toulouse").
        List<String> kept = words.stream()
                .sorted((a, b) -> Integer.compare(b.length(), a.length()))
                .limit(2)
                .toList();
        String second = kept.size() > 1 ? kept.get(1) : "";
        return centers.search(kept.getFirst(), second, Limit.of(MAX_RESULTS));
    }
}
