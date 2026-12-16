package com.packsport.cosmetic.internal.service;

import com.packsport.player.CardLooks;
import org.springframework.stereotype.Component;

import java.util.Collection;
import java.util.Map;
import java.util.UUID;

/** #300: the rating module asks how a player's card looks. */
@Component
class ChosenCardLooks implements CardLooks {

    private final CardRewardService rewards;

    ChosenCardLooks(CardRewardService rewards) {
        this.rewards = rewards;
    }

    @Override
    public CardLook of(UUID playerId, String sportCode) {
        return rewards.lookOf(playerId, sportCode);
    }

    @Override
    public Map<UUID, CardLook> ofPlayers(Collection<UUID> playerIds, String sportCode) {
        return rewards.looksOf(playerIds, sportCode);
    }
}
