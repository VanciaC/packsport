package com.packsport.rating.internal.dev;

import com.packsport.TestcontainersConfiguration;
import com.packsport.player.PlayerDirectory;
import com.packsport.rating.internal.service.CardNewsService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.ActiveProfiles;

import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

/** The {@code dev} profile runs the seeders when the context starts, on its own database. */
@SpringBootTest
@ActiveProfiles("dev")
@Import(TestcontainersConfiguration.class)
class DevCardViewSeederTest {

    @Autowired
    private CardNewsService news;

    @Autowired
    private PlayerDirectory players;

    @Test
    void aliceHasANewCardToDiscover() {
        UUID alice = players.findAllIds().getFirst();

        CardNewsService.CardNews aliceNews = news.news(alice, "FOOTBALL").orElseThrow();

        assertThat(aliceNews.newMatchCard()).isTrue();
        assertThat(aliceNews.newRatings()).isPositive();
    }

    @Test
    void theOtherPlayersHaveSeenTheirCard() {
        List<UUID> others = players.findAllIds().subList(1, 12);

        // Bob included: his latest match is locked, so it is not news yet.
        others.forEach(player -> assertThat(news.news(player, "FOOTBALL").orElseThrow())
                .isEqualTo(new CardNewsService.CardNews(0, false)));
    }
}
