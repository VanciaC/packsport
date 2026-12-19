package com.packsport.notification.internal.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.util.EnumMap;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;

/**
 * The push categories a player wants (#380). Written only once they change one: without a row,
 * every category is on ({@link #allOn}).
 */
@Entity
@Table(name = "push_preferences")
public class PushPreferences {

    @Id
    @Column(name = "player_id")
    private UUID playerId;

    @Column(nullable = false)
    private boolean matches = true;

    @Column(nullable = false)
    private boolean ratings = true;

    @Column(name = "friends_and_teams", nullable = false)
    private boolean friendsAndTeams = true;

    @Column(name = "card_and_badges", nullable = false)
    private boolean cardAndBadges = true;

    /** Required by JPA. Not meant to be called by application code. */
    protected PushPreferences() {
    }

    private PushPreferences(UUID playerId) {
        this.playerId = Objects.requireNonNull(playerId, "playerId");
    }

    /** The default of a player who never changed anything. */
    public static PushPreferences allOn(UUID playerId) {
        return new PushPreferences(playerId);
    }

    public boolean wants(PushCategory category) {
        return switch (category) {
            case MATCHES -> matches;
            case RATINGS -> ratings;
            case FRIENDS_AND_TEAMS -> friendsAndTeams;
            case CARD_AND_BADGES -> cardAndBadges;
        };
    }

    public void set(PushCategory category, boolean on) {
        switch (category) {
            case MATCHES -> matches = on;
            case RATINGS -> ratings = on;
            case FRIENDS_AND_TEAMS -> friendsAndTeams = on;
            case CARD_AND_BADGES -> cardAndBadges = on;
        }
    }

    /** Every category, in the enum's order, with whether it is on. */
    public Map<PushCategory, Boolean> asMap() {
        Map<PushCategory, Boolean> all = new EnumMap<>(PushCategory.class);
        for (PushCategory category : PushCategory.values()) {
            all.put(category, wants(category));
        }
        return all;
    }

    public UUID getPlayerId() {
        return playerId;
    }
}
