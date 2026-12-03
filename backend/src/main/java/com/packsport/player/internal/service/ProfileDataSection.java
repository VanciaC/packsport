package com.packsport.player.internal.service;

import com.packsport.media.ImageLibrary;
import com.packsport.player.PersonalDataSection;
import com.packsport.player.Sex;
import com.packsport.player.StrongFoot;
import com.packsport.player.internal.model.Player;
import com.packsport.player.internal.repository.PlayerRepository;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;

/** US-06: the profile in the export: identity, photo and playing profile. */
@Component
@Transactional(readOnly = true)
class ProfileDataSection implements PersonalDataSection {

    private final PlayerRepository players;

    ProfileDataSection(PlayerRepository players) {
        this.players = players;
    }

    @Override
    public String name() {
        return "profile";
    }

    @Override
    public int order() {
        return 10;
    }

    @Override
    public Object export(UUID playerId) {
        return players.findById(playerId).map(ProfileData::of).orElse(null);
    }

    /** @param photoUrl relative to the API, like everywhere else */
    record ProfileData(String handle, String nickname, String fullName, Sex sex, String photoUrl,
            StrongFoot strongFoot, Map<String, String> positions, Map<String, String> atouts,
            Map<String, Boolean> shownOnCard, Instant createdAt) {

        static ProfileData of(Player player) {
            return new ProfileData(player.getHandle(), player.getNickname(), player.getFullName(), player.getSex(),
                    ImageLibrary.urlOf(player.getPhotoImageId()), player.getStrongFoot(),
                    Map.copyOf(player.getPositions()), Map.copyOf(player.getAtouts()),
                    Map.of("position", player.isShowPosition(), "strongFoot", player.isShowStrongFoot(),
                            "atout", player.isShowAtout(), "manOfTheMatch", player.isShowManOfTheMatch()),
                    player.getCreatedAt());
        }
    }
}
