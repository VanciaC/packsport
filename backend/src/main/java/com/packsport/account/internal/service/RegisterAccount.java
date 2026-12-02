package com.packsport.account.internal.service;

import com.packsport.player.Sex;

/**
 * Input for signing up (US-01).
 *
 * @param nickname null when the player only gives their real name
 * @param fullName null when the player only gives a nickname
 * @param sex      null when not defined (#183)
 */
public record RegisterAccount(String email, String password, String nickname, String fullName, Sex sex) {
}
