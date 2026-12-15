package com.packsport.cosmetic.internal.service;

import com.packsport.cosmetic.internal.repository.PlayerCardLookRepository;
import com.packsport.cosmetic.internal.repository.PlayerCardRewardRepository;
import com.packsport.player.CardLooks.CardLook;
import com.packsport.player.PersonalDataSection;
import com.packsport.player.PlayerDeleting;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

/** US-06 for the card's look: it goes with the account, and is part of the export. */
@Component
class CosmeticPrivacy implements PersonalDataSection {

    private final PlayerCardRewardRepository rewards;
    private final PlayerCardLookRepository looks;

    CosmeticPrivacy(PlayerCardRewardRepository rewards, PlayerCardLookRepository looks) {
        this.rewards = rewards;
        this.looks = looks;
    }

    @EventListener
    @Transactional
    public void onPlayerDeleting(PlayerDeleting event) {
        rewards.deleteAll(rewards.findByPlayerId(event.playerId()));
        looks.deleteAll(looks.findByPlayerId(event.playerId()));
    }

    @Override
    public String name() {
        return "cardLook";
    }

    @Override
    public int order() {
        return 80;
    }

    @Override
    public Object export(UUID playerId) {
        return new ExportedCardLook(
                looks.findByPlayerId(playerId).stream()
                        .map(look -> new ExportedLook(look.getSportCode(), look.look()))
                        .toList(),
                rewards.findByPlayerId(playerId).stream()
                        .map(reward -> new ExportedReward(reward.getSportCode(), reward.getKind().name(),
                                reward.getCode(), reward.getUnlockedAt()))
                        .toList());
    }

    record ExportedCardLook(List<ExportedLook> looks, List<ExportedReward> rewards) {
    }

    record ExportedLook(String sportCode, CardLook look) {
    }

    record ExportedReward(String sportCode, String kind, String code, Instant unlockedAt) {
    }
}
