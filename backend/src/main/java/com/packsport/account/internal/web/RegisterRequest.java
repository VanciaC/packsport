package com.packsport.account.internal.web;

import com.packsport.account.internal.service.PasswordPolicy;
import com.packsport.account.internal.service.RegisterAccount;
import com.packsport.player.PlayerDirectory;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Request body for POST /api/auth/register. {@code nickname} and {@code fullName}
 * are both optional, but one of them is required. The password follows {@link PasswordPolicy}.
 */
record RegisterRequest(
        @NotBlank @Email @Size(max = 254) String email,
        @NotBlank @Size(min = PasswordPolicy.MIN_LENGTH, max = PasswordPolicy.MAX_LENGTH) String password,
        @Size(max = PlayerDirectory.NICKNAME_MAX_LENGTH) String nickname,
        @Size(max = PlayerDirectory.FULL_NAME_MAX_LENGTH) String fullName) {

    RegisterAccount toCommand() {
        return new RegisterAccount(email, password, nickname, fullName);
    }
}
