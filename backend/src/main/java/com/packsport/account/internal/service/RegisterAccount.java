package com.packsport.account.internal.service;

import com.packsport.player.Sex;

/**
 * Input for signing up (US-01).
 *
 * @param nickname null when the player only gives their real name
 * @param fullName null when the player only gives a nickname
 * @param sex        null when not defined (#183)
 * @param claimToken null for a new player; the token of a guest's link to take back that guest's
 *                   profile (US-52)
 */
public record RegisterAccount(String email, String password, String nickname, String fullName, Sex sex,
        String claimToken) {

    public RegisterAccount(String email, String password, String nickname, String fullName, Sex sex) {
        this(email, password, nickname, fullName, sex, null);
    }
}
