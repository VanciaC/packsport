package com.packsport.center.internal.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

/**
 * A sports center (#89), as imported from its source: an installation of Data ES, with its
 * five-a-side pitches counted. Updated at each import, never deleted: a center gone from the source
 * becomes inactive, out of the searches, and the matches played there keep it.
 */
@Entity
@Table(name = "center")
public class Center {

    @Id
    private UUID id;

    @Column(nullable = false)
    private String source;

    @Column(name = "external_id", nullable = false)
    private String externalId;

    @Column(nullable = false)
    private String name;

    private String address;

    @Column(name = "postal_code")
    private String postalCode;

    @Column(nullable = false)
    private String city;

    @Column(name = "city_code")
    private String cityCode;

    private Double latitude;

    private Double longitude;

    @Column(name = "pitch_count", nullable = false)
    private int pitchCount;

    @Column(name = "owner_type")
    private String ownerType;

    private String url;

    @Column(name = "search_text", nullable = false)
    private String searchText;

    @Column(nullable = false)
    private boolean active;

    @Column(name = "imported_at", nullable = false)
    private Instant importedAt;

    /** Required by JPA. Not meant to be called by application code. */
    protected Center() {
    }

    public Center(String source, String externalId, CenterData data, Instant now) {
        this.id = UUID.randomUUID();
        this.source = Objects.requireNonNull(source, "source");
        this.externalId = Objects.requireNonNull(externalId, "externalId");
        update(data, now);
    }

    /** The source's latest values; a center found again is active again. */
    public void update(CenterData data, Instant now) {
        this.name = data.name();
        this.address = data.address();
        this.postalCode = data.postalCode();
        this.city = data.city();
        this.cityCode = data.cityCode();
        this.latitude = data.latitude();
        this.longitude = data.longitude();
        this.pitchCount = data.pitchCount();
        this.ownerType = data.ownerType();
        this.url = data.url();
        this.searchText = SearchText.of(data.name(), data.postalCode(), data.city());
        this.active = true;
        this.importedAt = now;
    }

    /** Gone from the source: out of the searches, kept for the matches played there. */
    public void deactivate() {
        this.active = false;
    }

    public UUID getId() {
        return id;
    }

    public String getSource() {
        return source;
    }

    public String getExternalId() {
        return externalId;
    }

    public String getName() {
        return name;
    }

    public String getAddress() {
        return address;
    }

    public String getPostalCode() {
        return postalCode;
    }

    public String getCity() {
        return city;
    }

    public Double getLatitude() {
        return latitude;
    }

    public Double getLongitude() {
        return longitude;
    }

    public int getPitchCount() {
        return pitchCount;
    }

    public boolean isActive() {
        return active;
    }
}
