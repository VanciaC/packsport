package com.packsport.center;

import org.junit.jupiter.api.Test;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

class CenterSummaryTest {

    @Test
    void theLabelAddsTheCity() {
        assertThat(new CenterSummary(UUID.randomUUID(), "Le Five", "Créteil", "94000").label())
                .isEqualTo("Le Five, Créteil");
    }

    @Test
    void theLabelIsTheNameAloneWhenItSaysTheCity() {
        assertThat(new CenterSummary(UUID.randomUUID(), "UrbanSoccer de Toulouse-Sept Deniers", "Toulouse", "31200")
                .label()).isEqualTo("UrbanSoccer de Toulouse-Sept Deniers");
        assertThat(new CenterSummary(UUID.randomUUID(), "URBAN SOCCER EVRY", "Évry-Courcouronnes", "91000").label())
                .isEqualTo("URBAN SOCCER EVRY, Évry-Courcouronnes");
    }
}
