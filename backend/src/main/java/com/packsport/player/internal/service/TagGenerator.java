package com.packsport.player.internal.service;

import com.packsport.player.internal.model.Player;
import org.springframework.stereotype.Component;

import java.security.SecureRandom;
import java.util.random.RandomGenerator;

/**
 * Draws random player tags (US-01). Letters and digits that look alike (0 and O,
 * 1 and I) are left out, so a tag read aloud or copied by hand stays unambiguous.
 */
@Component
public class TagGenerator {

    static final String ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

    private final RandomGenerator random;

    public TagGenerator() {
        this(new SecureRandom());
    }

    TagGenerator(RandomGenerator random) {
        this.random = random;
    }

    /** 32^3 = 32,768 tags per name: plenty, even for a common nickname. */
    public String next() {
        StringBuilder tag = new StringBuilder(Player.TAG_LENGTH);
        for (int i = 0; i < Player.TAG_LENGTH; i++) {
            tag.append(ALPHABET.charAt(random.nextInt(ALPHABET.length())));
        }
        return tag.toString();
    }
}
