package com.packsport.center.internal.service;

import com.packsport.center.internal.model.Center;
import com.packsport.center.internal.model.SearchText;
import com.packsport.center.internal.repository.CenterRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Arrays;
import java.util.Comparator;
import java.util.List;

/**
 * Finds centers by name, postal code or city (#89), for the list a match's center is picked from,
 * from 3 letters (#292). Accents and case are ignored; the database picks the candidates, typos
 * forgiven, and {@link CenterRanking} puts the likeliest first: the start of a name before a city.
 */
@Service
@Transactional(readOnly = true)
public class CenterSearch {

    /** Below this, a search would list half of France. */
    static final int MIN_LENGTH = 3;
    static final int MAX_RESULTS = 20;
    /** How many candidates the database hands over to be ranked. */
    static final int CANDIDATES = 200;
    /** pg_trgm's word similarity a candidate needs when it does not contain the longest word. */
    static final double SIMILARITY = 0.35;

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
        // The longest word narrows the most.
        String longest = words.stream().max(Comparator.comparingInt(String::length)).orElse(text);
        return CenterRanking.rank(words, centers.candidates(text, longest, SIMILARITY, CANDIDATES), MAX_RESULTS);
    }
}
