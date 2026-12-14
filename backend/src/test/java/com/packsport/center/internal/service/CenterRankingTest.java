package com.packsport.center.internal.service;

import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class CenterRankingTest {

    private static double score(String search, String name, String place) {
        return CenterRanking.score(List.of(search.split(" ")), name, place);
    }

    @Test
    void theStartOfTheNameComesBeforeTheSameLettersInsideIt() {
        // "urban s": UrbanSoccer, not the "urban" of Villeurbanne.
        assertThat(score("urban s", "urbansoccer lyon", "69007 lyon"))
                .isGreaterThan(score("urban s", "soccer park villeurbanne", "69100 villeurbanne"));
    }

    @Test
    void aLongerWordCountsMoreThanTheLetterBeingTyped() {
        // "urban" opening a name beats the "s" opening one, with "urban" inside the city's name.
        assertThat(score("urban s", "urban five marseille prado", "13008 marseille"))
                .isGreaterThan(score("urban s", "soccer park villeurbanne", "69100 villeurbanne"));
    }

    @Test
    void aNameStartingWithTheSearchComesFirst() {
        assertThat(score("five", "five arena nantes", "44000 nantes"))
                .isGreaterThan(score("five", "city five marseille", "13011 marseille"));
    }

    @Test
    void theNameComesBeforeTheCity() {
        assertThat(score("lyon", "five lyon gerland", "69007 lyon"))
                .isGreaterThan(score("lyon", "soccer park", "69007 lyon"));
        assertThat(score("toul", "le five", "31400 toulouse")).isEqualTo(CenterRanking.PLACE_WORD_START * 4);
        assertThat(score("31", "le five", "31400 toulouse")).isEqualTo(CenterRanking.PLACE_WORD_START * 2);
    }

    @Test
    void everyWordMustBeFoundSomewhere() {
        assertThat(score("five toulouse", "le five", "31400 toulouse")).isPositive();
        assertThat(score("five marseille", "le five", "31400 toulouse")).isZero();
    }

    @Test
    void aTypoIsForgivenButCountsLess() {
        assertThat(score("socer", "soccer park", "69100 villeurbanne")).isEqualTo(CenterRanking.NAME_TYPO * 5);
        assertThat(score("tolouse", "le five", "31400 toulouse")).isEqualTo(CenterRanking.PLACE_TYPO * 7);
        assertThat(score("soccer", "soccer park", "69100 villeurbanne"))
                .isGreaterThan(score("socer", "soccer park", "69100 villeurbanne"));
    }

    @Test
    void aShortWordGetsNoTypoAllowance() {
        assertThat(score("fiv", "city cinq", "13011 marseille")).isZero();
    }

    @Test
    void oneLetterOffTheStartOfAWord() {
        assertThat(CenterRanking.oneLetterOff("socer", "soccer")).isTrue();
        assertThat(CenterRanking.oneLetterOff("soccre", "soccer")).isTrue();
        assertThat(CenterRanking.oneLetterOff("socc", "soccer")).isTrue();
        assertThat(CenterRanking.oneLetterOff("sxcxer", "soccer")).isFalse();
    }
}
