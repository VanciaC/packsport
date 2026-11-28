package com.packsport.player.internal.service;

import org.junit.jupiter.api.RepeatedTest;
import org.junit.jupiter.api.Test;

import java.util.HashSet;
import java.util.Set;
import java.util.random.RandomGenerator;

import static org.assertj.core.api.Assertions.assertThat;

class TagGeneratorTest {

    private final TagGenerator generator = new TagGenerator();

    @RepeatedTest(50)
    void drawsThreeUnambiguousCharacters() {
        assertThat(generator.next()).matches("[A-HJ-NP-Z2-9]{3}");
    }

    @Test
    void neverUsesCharactersThatLookAlike() {
        assertThat(TagGenerator.ALPHABET).doesNotContain("0", "O", "1", "I").hasSize(32);
    }

    @Test
    void drawsDifferentTags() {
        Set<String> tags = new HashSet<>();
        for (int i = 0; i < 100; i++) {
            tags.add(generator.next());
        }
        // 100 draws among 32,768 tags: a few collisions at most.
        assertThat(tags).hasSizeGreaterThan(90);
    }

    @Test
    void followsTheRandomSource() {
        RandomGenerator alwaysFirst = new RandomGenerator() {
            @Override
            public long nextLong() {
                return 0;
            }

            @Override
            public int nextInt(int bound) {
                return 0;
            }
        };

        assertThat(new TagGenerator(alwaysFirst).next()).isEqualTo("AAA");
    }
}
