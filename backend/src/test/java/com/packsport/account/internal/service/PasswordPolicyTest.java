package com.packsport.account.internal.service;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatIllegalArgumentException;

class PasswordPolicyTest {

    @ParameterizedTest
    @ValueSource(strings = {"abcdef1!", "Zizou-1998", "mot de passe 7!", "été2026€"})
    void acceptsValidPasswords(String password) {
        assertThatCode(() -> PasswordPolicy.check(password)).doesNotThrowAnyException();
    }

    @Test
    void eightCharactersIsTheMinimum() {
        assertThat(PasswordPolicy.problems("abcde1!")).containsExactly("be 8 to 64 characters");
        assertThat(PasswordPolicy.problems("abcdef1!")).isEmpty();
    }

    @Test
    void sixtyFourCharactersIsTheMaximum() {
        assertThat(PasswordPolicy.problems("a1!" + "x".repeat(61))).isEmpty();
        assertThat(PasswordPolicy.problems("a1!" + "x".repeat(62))).containsExactly("be 8 to 64 characters");
    }

    @Test
    void needsALetter() {
        assertThat(PasswordPolicy.problems("12345678!")).containsExactly("contain a letter");
    }

    @Test
    void needsADigit() {
        assertThat(PasswordPolicy.problems("abcdefgh!")).containsExactly("contain a digit");
    }

    @Test
    void needsASpecialCharacter() {
        assertThat(PasswordPolicy.problems("abcdefgh1")).containsExactly("contain a special character");
    }

    @Test
    void aSpaceIsNotASpecialCharacter() {
        assertThat(PasswordPolicy.problems("abcd efgh1")).containsExactly("contain a special character");
    }

    @Test
    void lettersFromOtherAlphabetsCount() {
        assertThat(PasswordPolicy.problems("éèàçùÉ1!")).isEmpty();
    }

    @Test
    void listsEveryBrokenRule() {
        assertThatIllegalArgumentException()
                .isThrownBy(() -> PasswordPolicy.check("abc"))
                .withMessage("Password must be 8 to 64 characters, contain a digit, contain a special character");
    }

    @Test
    void missingPasswordBreaksEveryRule() {
        assertThat(PasswordPolicy.problems(null)).hasSize(4);
    }
}
