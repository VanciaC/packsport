package com.packsport.badge.internal.service;

import com.packsport.badge.internal.service.rule.BadgeRule;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.ComponentScan;
import org.springframework.context.annotation.Configuration;
import org.springframework.test.context.junit.jupiter.SpringJUnitConfig;

import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

import static org.assertj.core.api.Assertions.assertThat;

/** The words of the unlock ceremony (#315), checked against the whole catalogue. */
@SpringJUnitConfig(UnlockWordsTest.Catalogue.class)
class UnlockWordsTest {

    /** The badges alone, without the database. */
    @Configuration
    @ComponentScan(basePackageClasses = BadgeRule.class)
    static class Catalogue {
    }

    @Autowired
    private List<BadgeRule> rules;

    @Test
    void everyBadgeHasItsWordsAndNoOther() {
        assertThat(UnlockWords.codes())
                .isEqualTo(rules.stream().map(BadgeRule::code).collect(Collectors.toSet()));
    }

    @Test
    void everyLevelHasItsOwnComment() {
        Set<String> comments = new HashSet<>();
        for (BadgeRule rule : rules) {
            assertThat(UnlockWords.comments(rule.code())).as(rule.code()).isEqualTo(rule.thresholds().size());
            for (int level = 1; level <= rule.thresholds().size(); level++) {
                assertThat(UnlockWords.reason(rule, level)).as(rule.code()).isNotBlank().doesNotContain("%");
                assertThat(comments.add(UnlockWords.comment(rule, level))).as(rule.code() + " " + level).isTrue();
            }
        }
    }

    @Test
    void theReasonTellsTheLevelReached() {
        assertThat(UnlockWords.reason(rule("GOALS"), 4)).isEqualTo("Tu as marqué 100 buts.");
        assertThat(UnlockWords.reason(rule("PEAK"), 4))
                .isEqualTo("Tu tournes à 7,5 de moyenne sur tes 3 derniers matchs notés.");
        assertThat(UnlockWords.reason(rule("PROGRESS"), 1)).contains("a pris 0,5 entre");
    }

    @Test
    void everyBadgeWithLevelsTellsWhichOneInItsReason() {
        assertThat(rules).filteredOn(rule -> rule.thresholds().size() > 1)
                .allSatisfy(rule -> assertThat(UnlockWords.reason(rule, 1))
                        .as(rule.code())
                        .isNotEqualTo(UnlockWords.reason(rule, 2)));
    }

    private BadgeRule rule(String code) {
        return rules.stream().filter(rule -> rule.code().equals(code)).findFirst().orElseThrow();
    }
}
