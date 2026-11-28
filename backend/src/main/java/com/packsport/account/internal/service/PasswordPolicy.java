package com.packsport.account.internal.service;

import java.util.ArrayList;
import java.util.List;

/**
 * Password rules (US-01): 8 to 64 characters, with at least one letter, one digit
 * and one special character. A special character is anything that is neither a
 * letter, a digit nor a space ({@code - ! @ # € _}...), so no symbol a player
 * might use is refused.
 */
public final class PasswordPolicy {

    public static final int MIN_LENGTH = 8;
    // BCrypt only reads the first 72 bytes of a password: stay well below.
    public static final int MAX_LENGTH = 64;

    private PasswordPolicy() {
    }

    /**
     * @throws IllegalArgumentException listing every rule the password breaks
     */
    public static void check(String password) {
        List<String> problems = problems(password);
        if (!problems.isEmpty()) {
            throw new IllegalArgumentException("Password must " + String.join(", ", problems));
        }
    }

    /** The rules this password breaks, empty when it is valid. */
    static List<String> problems(String password) {
        String value = password == null ? "" : password;
        List<String> problems = new ArrayList<>();
        if (value.length() < MIN_LENGTH || value.length() > MAX_LENGTH) {
            problems.add("be " + MIN_LENGTH + " to " + MAX_LENGTH + " characters");
        }
        if (value.codePoints().noneMatch(Character::isLetter)) {
            problems.add("contain a letter");
        }
        if (value.codePoints().noneMatch(Character::isDigit)) {
            problems.add("contain a digit");
        }
        if (value.codePoints().noneMatch(PasswordPolicy::isSpecial)) {
            problems.add("contain a special character");
        }
        return problems;
    }

    private static boolean isSpecial(int codePoint) {
        return !Character.isLetterOrDigit(codePoint) && !Character.isWhitespace(codePoint);
    }
}
