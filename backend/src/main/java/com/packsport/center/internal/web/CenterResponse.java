package com.packsport.center.internal.web;

import com.packsport.center.internal.model.Center;

import java.util.UUID;

/** A center in the search results. */
public record CenterResponse(UUID id, String name, String address, String postalCode, String city,
        Double latitude, Double longitude, int pitchCount) {

    static CenterResponse of(Center center) {
        return new CenterResponse(center.getId(), center.getName(), center.getAddress(), center.getPostalCode(),
                center.getCity(), center.getLatitude(), center.getLongitude(), center.getPitchCount());
    }
}
