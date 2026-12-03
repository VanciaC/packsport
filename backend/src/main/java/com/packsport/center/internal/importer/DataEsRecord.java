package com.packsport.center.internal.importer;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

/**
 * One five-a-side pitch of Data ES ("équipement"), with its installation ("installation", the
 * center). Only the fields the import keeps; the names are those of the dataset.
 */
@JsonIgnoreProperties(ignoreUnknown = true)
record DataEsRecord(
        @JsonProperty("equip_numero") String pitchId,
        @JsonProperty("inst_numero") String installationId,
        @JsonProperty("inst_nom") String name,
        @JsonProperty("inst_adresse") String address,
        @JsonProperty("inst_cp") String postalCode,
        @JsonProperty("new_name") String city,
        @JsonProperty("new_code") String cityCode,
        @JsonProperty("equip_coordonnees") Coordinates coordinates,
        @JsonProperty("equip_prop_type") String ownerType,
        @JsonProperty("equip_url") String url,
        @JsonProperty("inst_hs_bool") String outOfService) {

    @JsonIgnoreProperties(ignoreUnknown = true)
    record Coordinates(Double lat, Double lon) {
    }

    /** "Oui" when the installation is out of service: not offered. */
    boolean isOutOfService() {
        return "Oui".equalsIgnoreCase(outOfService);
    }
}
