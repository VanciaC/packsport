package com.packsport.notification.internal.service;

import com.packsport.badge.BadgeDirectory;
import com.packsport.badge.BadgeDirectory.NewBadge;
import com.packsport.cosmetic.CardRewardNews;
import com.packsport.notification.internal.model.PushCategory;
import com.packsport.notification.internal.repository.PushDigestLog;
import com.packsport.player.Sex;
import com.packsport.rating.RatingNews;
import com.packsport.sport.SportCatalog;
import com.packsport.sport.SportConfig;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.time.Instant;
import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * What the periodic check pushes, and that it pushes each piece of news once (#382). The log is a
 * set in memory, as the table would keep it.
 */
class PushDigestTest {

    private static final Instant NOW = Instant.parse("2026-12-19T18:00:00Z");

    private final RatingNews ratings = mock(RatingNews.class);
    private final BadgeDirectory badges = mock(BadgeDirectory.class);
    private final CardRewardNews rewards = mock(CardRewardNews.class);
    private final SportCatalog sports = mock(SportCatalog.class);
    private final PushDigestLog log = mock(PushDigestLog.class);
    private final NewsDoneService newsDone = mock(NewsDoneService.class);
    private final PushDispatcher dispatcher = mock(PushDispatcher.class);
    private final PushDigest digest = new PushDigest(ratings, badges, rewards, sports, log, newsDone, dispatcher);

    private final UUID player = UUID.randomUUID();
    private final Set<String> claimed = new HashSet<>();

    @BeforeEach
    void setUp() {
        SportConfig football = mock(SportConfig.class);
        when(football.code()).thenReturn("FOOTBALL");
        when(sports.findAllActive()).thenReturn(List.of(football));
        when(log.claim(eq(player), anyString(), any())).thenAnswer(call -> claimed.add(call.getArgument(1)));
        when(ratings.toRate(player)).thenReturn(List.of());
        when(ratings.cardChange(player, "FOOTBALL")).thenReturn(Optional.empty());
        when(badges.unseen(eq(player), eq("FOOTBALL"), any())).thenReturn(List.of());
        when(rewards.unseen(eq(player), eq("FOOTBALL"), any())).thenReturn(List.of());
    }

    @Test
    void aMatchJustOpenedToRateIsPushedOnce() {
        when(ratings.toRate(player)).thenReturn(List.of(
                new RatingNews.ToRate(UUID.randomUUID(), NOW.plus(Duration.ofHours(70)), List.of(Sex.MAN, Sex.MAN)),
                new RatingNews.ToRate(UUID.randomUUID(), NOW.plus(Duration.ofHours(71)), List.of(Sex.WOMAN))));

        digest.check(player, NOW);
        digest.check(player, NOW.plusSeconds(300));

        verify(dispatcher, times(1)).send(eq(player), eq(PushCategory.RATINGS),
                argThat(m -> m.body().equals("3 joueurs attendent ta note")));
    }

    @Test
    void theReminderGoesTwelveHoursBeforeRatingClosesIfTeammatesAreLeft() {
        UUID match = UUID.randomUUID();
        Instant closes = NOW.plus(Duration.ofHours(30));
        when(ratings.toRate(player)).thenReturn(List.of(new RatingNews.ToRate(match, closes, List.of(Sex.MAN))));
        digest.check(player, NOW);

        Instant later = closes.minus(Duration.ofHours(11));
        digest.check(player, later);
        digest.check(player, later.plusSeconds(300));

        verify(dispatcher, times(1)).send(eq(player), eq(PushCategory.RATINGS),
                argThat(m -> m.title().equals("Le vote ferme bientôt")));
        verify(dispatcher, times(2)).send(eq(player), eq(PushCategory.RATINGS), any());
    }

    @Test
    void aMatchMarkedDoneInANewsPanelGetsNoReminder() {
        UUID match = UUID.randomUUID();
        Instant closes = NOW.plus(Duration.ofHours(30));
        when(ratings.toRate(player)).thenReturn(List.of(new RatingNews.ToRate(match, closes, List.of(Sex.MAN))));
        digest.check(player, NOW);

        // #394: the player ticked "Marquer comme fait" on "Noter mes coéquipiers".
        when(newsDone.isDone(player, "rate:" + match)).thenReturn(true);
        digest.check(player, closes.minus(Duration.ofHours(11)));

        verify(dispatcher, times(1)).send(eq(player), eq(PushCategory.RATINGS), any());
        verify(dispatcher, never()).send(eq(player), any(), argThat(m -> m.title().equals("Le vote ferme bientôt")));
    }

    @Test
    void aMatchMarkedDoneBeforeItsRatingIsPushedIsNeverPushed() {
        UUID match = UUID.randomUUID();
        when(ratings.toRate(player)).thenReturn(List.of(
                new RatingNews.ToRate(match, NOW.plus(Duration.ofHours(70)), List.of(Sex.MAN))));
        when(newsDone.isDone(player, "rate:" + match)).thenReturn(true);

        digest.check(player, NOW);

        verify(dispatcher, never()).send(any(), any(), any());
    }

    @Test
    void aMatchFoundWhenAlreadyClosingGetsTheReminderOnly() {
        when(ratings.toRate(player)).thenReturn(List.of(
                new RatingNews.ToRate(UUID.randomUUID(), NOW.plus(Duration.ofHours(2)), List.of(Sex.MAN))));

        digest.check(player, NOW);

        verify(dispatcher, times(1)).send(eq(player), eq(PushCategory.RATINGS), any());
        verify(dispatcher).send(eq(player), any(), argThat(m -> m.title().equals("Le vote ferme bientôt")));
    }

    @Test
    void severalRatingsArrivingTogetherGiveOnePushUntilTheCardIsSeen() {
        when(ratings.cardChange(player, "FOOTBALL")).thenReturn(Optional.of(new RatingNews.CardChange(null, 1, 12)));
        digest.check(player, NOW);
        when(ratings.cardChange(player, "FOOTBALL")).thenReturn(Optional.of(new RatingNews.CardChange(null, 4, 12)));
        digest.check(player, NOW.plusSeconds(300));

        verify(dispatcher, times(1)).send(eq(player), eq(PushCategory.CARD_AND_BADGES),
                argThat(m -> m.title().equals("Nouvelles notes !")));

        // The player looked at their card (12 + 4 seen), then more ratings came.
        when(ratings.cardChange(player, "FOOTBALL")).thenReturn(Optional.of(new RatingNews.CardChange(null, 2, 16)));
        digest.check(player, NOW.plusSeconds(600));

        verify(dispatcher, times(2)).send(eq(player), eq(PushCategory.CARD_AND_BADGES), any());
    }

    @Test
    void aNewMatchCardSaysItAllOncePerMatch() {
        UUID match = UUID.randomUUID();
        when(ratings.cardChange(player, "FOOTBALL")).thenReturn(Optional.of(new RatingNews.CardChange(match, 5, 12)));

        digest.check(player, NOW);
        digest.check(player, NOW.plusSeconds(300));

        verify(dispatcher, times(1)).send(eq(player), eq(PushCategory.CARD_AND_BADGES), any());
        verify(dispatcher).send(eq(player), any(), argThat(m -> m.title().equals("Nouvelle carte dispo !")));
    }

    @Test
    void badgesFoundTogetherMakeOnePushAndALevelUpAnother() {
        NewBadge peak = new NewBadge("PEAK", 2, "Sommet", "SILVER");
        NewBadge firstGoal = new NewBadge("FIRST_GOAL", 1, "Premier but", null);
        when(badges.unseen(eq(player), eq("FOOTBALL"), any())).thenReturn(List.of(peak, firstGoal));
        digest.check(player, NOW);
        // Still not seen, plus a level up.
        when(badges.unseen(eq(player), eq("FOOTBALL"), any()))
                .thenReturn(List.of(new NewBadge("PEAK", 3, "Sommet", "GOLD"), firstGoal));
        digest.check(player, NOW.plusSeconds(300));

        verify(dispatcher).send(eq(player), eq(PushCategory.CARD_AND_BADGES),
                argThat(m -> m.title().equals("2 nouveaux badges")));
        verify(dispatcher).send(eq(player), eq(PushCategory.CARD_AND_BADGES),
                argThat(m -> m.body().equals("Sommet · Or")));
    }

    @Test
    void cardRewardsArePushedOnce() {
        when(rewards.unseen(eq(player), eq("FOOTBALL"), any()))
                .thenReturn(List.of(new CardRewardNews.NewReward("FRAME", "FLAMES", "Flammes")));

        digest.check(player, NOW);
        digest.check(player, NOW.plusSeconds(300));

        verify(dispatcher, times(1)).send(eq(player), eq(PushCategory.CARD_AND_BADGES),
                argThat(m -> m.body().equals("Cadre · Flammes")));
    }

    @Test
    void nothingNewPushesNothing() {
        digest.check(player, NOW);

        verify(dispatcher, never()).send(any(), any(), any());
    }
}
