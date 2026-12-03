package com.packsport.center;

import com.packsport.center.internal.model.SearchText;

import java.util.UUID;

/** A center as other modules see it, e.g. to show where a match is played. */
public record CenterSummary(UUID id, String name, String city, String postalCode) {

    /**
     * How a match shows its center: "Le Five, Créteil", or the name alone when it already says the
     * city ("UrbanSoccer de Toulouse-Sept Deniers").
     */
    public String label() {
        return SearchText.of(name).contains(SearchText.of(city)) ? name : name + ", " + city;
    }
}
