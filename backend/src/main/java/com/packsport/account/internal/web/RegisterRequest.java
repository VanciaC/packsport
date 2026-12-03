package com.packsport.account.internal.web;

import com.packsport.account.internal.service.PasswordPolicy;
import com.packsport.account.internal.service.RegisterAccount;
import com.packsport.player.PlayerDirectory;
import com.packsport.player.Sex;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Request body for POST /api/auth/register. {@code nickname} and {@code fullName}
 * are both optional, but one of them is required. The password follows {@link PasswordPolicy}.
 * {@code sex} is optional (#183): MAN or WOMAN, left out when not defined. {@code claimToken} is
 * optional (US-52): the token of a guest's link, so the new account takes back that guest's
 * profile, their matches and ratings.
 */
record RegisterRequest(
        @NotBlank @Email @Size(max = 254) String email,
        @NotBlank @Size(min = PasswordPolicy.MIN_LENGTH, max = PasswordPolicy.MAX_LENGTH) String password,
        @Size(max = PlayerDirectory.NICKNAME_MAX_LENGTH) String nickname,
        @Size(max = PlayerDirectory.FULL_NAME_MAX_LENGTH) String fullName,
        Sex sex,
        @Size(max = 64) String claimToken) {

    RegisterAccount toCommand() {
        return new RegisterAccount(email, password, nickname, fullName, sex, claimToken);
    }
}
