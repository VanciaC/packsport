package com.packsport.center.internal.model;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class SearchTextTest {

    @Test
    void dropsAccentsCaseAndPunctuation() {
        assertThat(SearchText.of("Évry-Courcouronnes")).isEqualTo("evry courcouronnes");
        assertThat(SearchText.of("  URBAN   Soccer ")).isEqualTo("urban soccer");
    }

    @Test
    void joinsThePartsAndSkipsTheMissingOnes() {
        assertThat(SearchText.of("Le Cinq", null, "42000", " ", "Saint-Étienne")).isEqualTo("le cinq 42000 saint etienne");
    }
}
