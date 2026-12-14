package com.packsport.center.internal.service;

import com.packsport.center.internal.model.Center;
import com.packsport.center.internal.model.SearchText;

import java.util.Arrays;
import java.util.Comparator;
import java.util.List;

/**
 * Orders the centers a search found (#292), best first, like a search engine would: what the
 * player types is most often the start of the center's name, sometimes its city, sometimes with a
 * typo. Each word of the search scores where it is found, times its letters (a word of five
 * letters says more than the one letter being typed), and a center where one word is found
 * nowhere, not even with a typo, is left out:
 * <ul>
 *   <li>a word of the name starting with it ("urban" in "UrbanSoccer Lyon"): {@value #NAME_WORD_START};</li>
 *   <li>inside the name ("soccer" in "UrbanSoccer"): {@value #NAME_INSIDE};</li>
 *   <li>a word of the city or postal code starting with it ("toul", "31"): {@value #PLACE_WORD_START};</li>
 *   <li>inside the city ("urban" in "Villeurbanne"): {@value #PLACE_INSIDE};</li>
 *   <li>one letter off a word of the name ("socer"): {@value #NAME_TYPO}, of the city: {@value #PLACE_TYPO}.</li>
 * </ul>
 * A name that starts with the whole search, spaces aside, gets {@value #NAME_START_BONUS} more
 * per letter: "five" puts "Five Arena" before "City Five". Ties go by name.
 */
final class CenterRanking {

    static final double NAME_WORD_START = 4;
    static final double NAME_INSIDE = 2.5;
    static final double PLACE_WORD_START = 2;
    static final double PLACE_INSIDE = 1;
    static final double NAME_TYPO = 1.5;
    static final double PLACE_TYPO = 0.8;
    static final double NAME_START_BONUS = 3;
    /** Below this, a word one letter off would match almost anything: "fiv" is not "five". */
    static final int TYPO_MIN_LENGTH = 4;

    private CenterRanking() {
    }

    /** The best `limit` centers for the search's words (already {@link SearchText} normalized). */
    static List<Center> rank(List<String> words, List<Center> candidates, int limit) {
        record Scored(Center center, double score) {
        }
        return candidates.stream()
                .map(center -> new Scored(center, score(words,
                        SearchText.of(center.getName()),
                        SearchText.of(center.getPostalCode(), center.getCity()))))
                .filter(scored -> scored.score() > 0)
                .sorted(Comparator.comparingDouble(Scored::score).reversed()
                        
                        // By name, accents aside: "Évry" sorts with the E.
                        .thenComparing(scored -> SearchText.of(scored.center().getName())))
                .limit(limit)
                .map(Scored::center)
                .toList();
    }

    /**
     * How well a center answers the search: the sum of its words' scores times their letters, or
     * 0 when a word is found nowhere. `name` and `place` (postal code and city) are normalized.
     */
    static double score(List<String> words, String name, String place) {
        List<String> nameWords = Arrays.asList(name.split(" "));
        List<String> placeWords = Arrays.asList(place.split(" "));
        double total = 0;
        for (String word : words) {
            double found = wordScore(word, name, nameWords, place, placeWords);
            if (found == 0) {
                return 0;
            }
            total += found * word.length();
        }
        String typed = String.join("", words);
        if (name.replace(" ", "").startsWith(typed)) {
            total += NAME_START_BONUS * typed.length();
        }
        return total;
    }

    private static double wordScore(String word, String name, List<String> nameWords,
                                    String place, List<String> placeWords) {
        if (nameWords.stream().anyMatch(each -> each.startsWith(word))) {
            return NAME_WORD_START;
        }
        if (name.contains(word)) {
            return NAME_INSIDE;
        }
        if (placeWords.stream().anyMatch(each -> each.startsWith(word))) {
            return PLACE_WORD_START;
        }
        if (place.contains(word)) {
            return PLACE_INSIDE;
        }
        if (word.length() >= TYPO_MIN_LENGTH) {
            if (nameWords.stream().anyMatch(each -> oneLetterOff(word, each))) {
                return NAME_TYPO;
            }
            if (placeWords.stream().anyMatch(each -> oneLetterOff(word, each))) {
                return PLACE_TYPO;
            }
        }
        return 0;
    }

    /**
     * Whether `typed` is the start of `word` with one letter missing, extra, wrong, or two letters
     * swapped: "socer", "soccre", "tolouse" for "soccer" and "toulouse". The word may go on after
     * it: the player is still typing.
     */
    static boolean oneLetterOff(String typed, String word) {
        for (int length = typed.length() - 1; length <= typed.length() + 1; length++) {
            if (length > 0 && length <= word.length() && distance(typed, word.substring(0, length)) <= 1) {
                return true;
            }
        }
        return false;
    }

    /** Edits from one text to the other, a swap of two letters side by side counting as one. */
    private static int distance(String a, String b) {
        int[][] d = new int[a.length() + 1][b.length() + 1];
        for (int i = 0; i <= a.length(); i++) {
            d[i][0] = i;
        }
        for (int j = 0; j <= b.length(); j++) {
            d[0][j] = j;
        }
        for (int i = 1; i <= a.length(); i++) {
            for (int j = 1; j <= b.length(); j++) {
                int cost = a.charAt(i - 1) == b.charAt(j - 1) ? 0 : 1;
                d[i][j] = Math.min(Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1), d[i - 1][j - 1] + cost);
                if (i > 1 && j > 1 && a.charAt(i - 1) == b.charAt(j - 2) && a.charAt(i - 2) == b.charAt(j - 1)) {
                    d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
                }
            }
        }
        return d[a.length()][b.length()];
    }
}
