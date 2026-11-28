package com.packsport.account.internal.service;

/**
 * Input for signing up (US-01).
 *
 * @param nickname null when the player only gives their real name
 * @param fullName null when the player only gives a nickname
 */
public record RegisterAccount(String email, String password, String nickname, String fullName) {
}
