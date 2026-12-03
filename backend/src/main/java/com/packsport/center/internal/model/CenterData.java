package com.packsport.center.internal.model;

/**
 * What the source says about a center, ready to be saved.
 *
 * @param pitchCount the five-a-side pitches of the installation, at least 1
 */
public record CenterData(String name, String address, String postalCode, String city, String cityCode,
        Double latitude, Double longitude, int pitchCount, String ownerType, String url) {

    public CenterData {
        if (name == null || name.isBlank()) {
            throw new IllegalArgumentException("A center needs a name");
        }
        if (city == null || city.isBlank()) {
            throw new IllegalArgumentException("A center needs a city");
        }
        if (pitchCount < 1) {
            throw new IllegalArgumentException("A center has at least one pitch");
        }
    }
}
