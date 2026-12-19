package com.packsport.notification.internal.service;

import com.packsport.badge.BadgeDirectory.NewBadge;
import com.packsport.cosmetic.CardRewardNews.NewReward;
import com.packsport.notification.internal.model.PushCategory;
import com.packsport.notification.internal.service.NoticeMessages.Push;
import com.packsport.player.Sex;
import org.junit.jupiter.api.Test;

import java.util.Arrays;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

/** The words of the periodic pushes (#382), as "Du nouveau !" says them. */
class DigestMessagesTest {

    private static final UUID MATCH = UUID.fromString("00000000-0000-0000-0000-00000000000a");
    private static final UUID OTHER = UUID.fromString("00000000-0000-0000-0000-00000000000b");

    @Test
    void teammatesToRateAgreeWithThem() {
        Push two = DigestMessages.toRate(List.of(MATCH, OTHER), List.of(Sex.WOMAN, Sex.MAN));
        Push her = DigestMessages.toRate(List.of(MATCH), List.of(Sex.WOMAN));

        assertThat(two.category()).isEqualTo(PushCategory.RATINGS);
        assertThat(two.message().title()).isEqualTo("Tes coéquipiers t’attendent");
        assertThat(two.message().body()).isEqualTo("2 joueurs attendent ta note");
        assertThat(two.message().url()).as("two matches: the list").isEqualTo("/rate");
        assertThat(her.message().url()).as("#393: one match opens at it").isEqualTo("/rate?match=" + MATCH);
        assertThat(her.message().title()).isEqualTo("Tes coéquipières t’attendent");
        assertThat(her.message().body()).isEqualTo("1 joueuse attend ta note");
        assertThat(DigestMessages.toRate(List.of(MATCH), Arrays.asList(Sex.WOMAN, null)).message().body())
                .isEqualTo("2 joueurs attendent ta note");
    }

    @Test
    void theReminderSaysTimeIsShort() {
        Push reminder = DigestMessages.reminder(List.of(MATCH), List.of(Sex.MAN, Sex.MAN, Sex.MAN));

        assertThat(reminder.category()).isEqualTo(PushCategory.RATINGS);
        assertThat(reminder.message().title()).isEqualTo("Le vote ferme bientôt");
        assertThat(reminder.message().body()).isEqualTo("Plus que quelques heures : 3 joueurs attendent ta note");
        assertThat(reminder.message().tag()).as("replaces the push of the opening")
                .isEqualTo(DigestMessages.toRate(List.of(MATCH), List.of(Sex.MAN)).message().tag());
        assertThat(reminder.message().url()).isEqualTo("/rate?match=" + MATCH);
    }

    @Test
    void theCardOpensMonPack() {
        assertThat(DigestMessages.newMatchCard().message().title()).isEqualTo("Nouvelle carte dispo !");
        assertThat(DigestMessages.newRatings().message().title()).isEqualTo("Nouvelles notes !");
        assertThat(DigestMessages.newRatings().category()).isEqualTo(PushCategory.CARD_AND_BADGES);
        assertThat(DigestMessages.newRatings().message().url()).isEqualTo("/card");
    }

    @Test
    void oneBadgeIsNamedSeveralAreCounted() {
        Push one = DigestMessages.badges(List.of(new NewBadge("PEAK", 3, "Sommet", "GOLD")));
        Push single = DigestMessages.badges(List.of(new NewBadge("FIRST_GOAL", 1, "Premier but", null)));
        Push two = DigestMessages.badges(List.of(new NewBadge("PEAK", 3, "Sommet", "GOLD"),
                new NewBadge("FIRST_GOAL", 1, "Premier but", null)));

        assertThat(one.message().title()).isEqualTo("Nouveau badge !");
        assertThat(one.message().body()).isEqualTo("Sommet · Or");
        assertThat(one.message().url()).isEqualTo("/card?section=badges");
        assertThat(single.message().body()).isEqualTo("Premier but");
        assertThat(two.message().title()).isEqualTo("2 nouveaux badges");
        assertThat(two.message().body()).isEqualTo("Va voir ta vitrine");
    }

    @Test
    void oneRewardIsNamedSeveralAreCounted() {
        Push one = DigestMessages.rewards(List.of(new NewReward("FRAME", "FLAMES", "Flammes")));
        Push two = DigestMessages.rewards(List.of(new NewReward("FRAME", "FLAMES", "Flammes"),
                new NewReward("AURA", "GLOW", "Halo")));

        assertThat(one.message().title()).isEqualTo("Nouvelle récompense !");
        assertThat(one.message().body()).isEqualTo("Cadre · Flammes");
        assertThat(one.message().url()).isEqualTo("/card-look");
        assertThat(two.message().title()).isEqualTo("2 récompenses pour ta carte");
    }
}
