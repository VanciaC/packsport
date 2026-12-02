package com.packsport.team.internal.service;

import com.packsport.team.internal.model.Team;
import org.springframework.stereotype.Component;

import java.security.SecureRandom;
import java.util.random.RandomGenerator;

/**
 * Draws random team tags (US-53), like the player module does for players. Letters and digits that
 * look alike (0 and O, 1 and I) are left out, so a tag read aloud or copied by hand stays
 * unambiguous. Its own copy rather than the player module's: a module only shares its public API.
 */
@Component
public class TeamTagGenerator {

    static final String ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

    private final RandomGenerator random;

    public TeamTagGenerator() {
        this(new SecureRandom());
    }

    TeamTagGenerator(RandomGenerator random) {
        this.random = random;
    }

    public String next() {
        StringBuilder tag = new StringBuilder(Team.TAG_LENGTH);
        for (int i = 0; i < Team.TAG_LENGTH; i++) {
            tag.append(ALPHABET.charAt(random.nextInt(ALPHABET.length())));
        }
        return tag.toString();
    }
}
