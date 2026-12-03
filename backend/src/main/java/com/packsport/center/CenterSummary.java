package com.packsport.center;

import java.util.UUID;

/** A center as other modules see it, e.g. to show where a match is played. */
public record CenterSummary(UUID id, String name, String city, String postalCode) {
}
