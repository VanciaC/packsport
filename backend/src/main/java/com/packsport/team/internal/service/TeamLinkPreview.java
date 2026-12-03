package com.packsport.team.internal.service;

import com.packsport.player.PlayerProfile;
import com.packsport.team.internal.model.Team;

/**
 * What the page of an invitation link shows before joining (US-08), to someone who may not have
 * an account yet: the team and who leads it.
 *
 * @param captain null if the captain's profile is gone
 */
public record TeamLinkPreview(Team team, PlayerProfile captain) {
}
