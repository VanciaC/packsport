package com.packsport.sport;

import com.packsport.TestcontainersConfiguration;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/**
 * Runs against the data inserted by the Flyway migrations, on a real Postgres
 * started by Testcontainers.
 */
@SpringBootTest
@Import(TestcontainersConfiguration.class)
class SportCatalogTest {

    @Autowired
    private SportCatalog catalog;

    @Test
    void footballIsConfiguredWithItsCategoriesAndStats() {
        SportConfig football = catalog.findActive("FOOTBALL").orElseThrow();

        assertThat(football.name()).isEqualTo("Football");
        assertThat(football.playersPerSide()).isEqualTo(5);
        assertThat(football.maxSubstitutes()).isEqualTo(5);
        assertThat(football.formats()).containsExactly(5, 7, 8, 11);
        assertThat(football.ratingCategories())
                .extracting(SportConfig.Category::code)
                .containsExactly("SPEED", "TECHNIQUE", "PASSING", "SHOOTING", "DEFENDING", "TEAMWORK", "FAIR_PLAY");
        assertThat(football.stats())
                .extracting(SportConfig.Stat::code)
                .containsExactly("GOALS", "ASSISTS");
        assertThat(football.positions())
                .extracting(SportConfig.Position::code)
                .containsExactly("GOALKEEPER", "DEFENDER", "MIDFIELDER", "FORWARD", "VERSATILE");
        assertThat(football.hasPosition("MIDFIELDER")).isTrue();
        assertThat(football.hasPosition("POINT_GUARD")).isFalse();
    }

    @Test
    void fairPlayIsRatedButNotDrawnOnTheRadar() {
        SportConfig football = catalog.findActive("FOOTBALL").orElseThrow();

        assertThat(football.radarCategories())
                .hasSize(6)
                .extracting(SportConfig.Category::code)
                .doesNotContain("FAIR_PLAY");
    }

    @Test
    void everyActiveSportAllowsItsDefaultFormat() {
        assertThat(catalog.findAllActive()).isNotEmpty().allSatisfy(sport ->
                assertThat(sport.allowsFormat(sport.playersPerSide())).isTrue());
    }

    @Test
    void footballDoesNotAllowSixASide() {
        assertThat(catalog.findActive("FOOTBALL").orElseThrow().allowsFormat(6)).isFalse();
    }

    @Test
    void unknownSportHasNoConfig() {
        assertThat(catalog.findActive("CURLING")).isEmpty();
    }

    @Test
    void everyActiveSportHasScoringRules() {
        assertThat(catalog.findAllActive()).isNotEmpty().allSatisfy(sport ->
                assertThat(catalog.rulesFor(sport.code()).sportCode()).isEqualTo(sport.code()));
    }

    @Test
    void unknownSportHasNoRules() {
        assertThatThrownBy(() -> catalog.rulesFor("CURLING"))
                .isInstanceOf(UnknownSportException.class)
                .hasMessageContaining("CURLING");
    }
}
