package com.packsport.rating.internal.dev;

import com.packsport.match.MatchDirectory;
import com.packsport.match.MatchSummary;
import com.packsport.player.PlayerDirectory;
import com.packsport.rating.internal.model.CardView;
import com.packsport.rating.internal.model.PlayerRating;
import com.packsport.rating.internal.repository.CardViewRepository;
import com.packsport.rating.internal.repository.PlayerRatingRepository;
import com.packsport.rating.internal.service.CardNewsService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

/**
 * Demo card views for the {@code dev} profile (US-59, #188), after the demo ratings: every
 * player has looked at their card, so no badge shows, except Alice, the demo login. She looked
 * at it before the latest match, so its ratings are news: the "NEW" sticker on "Ma carte" and
 * her new match card to reveal.
 */
@Component
@Profile("dev")
@Order(5)
class DevCardViewSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DevCardViewSeeder.class);
    private static final String SPORT = "FOOTBALL";

    private final CardViewRepository views;
    private final CardNewsService news;
    private final PlayerRatingRepository ratings;
    private final MatchDirectory matches;
    private final PlayerDirectory players;

    DevCardViewSeeder(CardViewRepository views, CardNewsService news, PlayerRatingRepository ratings,
                      MatchDirectory matches, PlayerDirectory players) {
        this.views = views;
        this.news = news;
        this.ratings = ratings;
        this.matches = matches;
        this.players = players;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (views.count() > 0) {
            log.info("Card views already exist, demo card views not seeded");
            return;
        }
        List<MatchSummary> scored = matches.findWithScore();
        if (scored.size() < 2 || ratings.count() == 0) {
            log.warn("Demo card views need two rated matches: not seeded. Run `make db-reset` for a clean demo");
            return;
        }
        List<UUID> all = players.findAllIds();
        UUID alice = all.getFirst();
        for (UUID player : all) {
            if (!player.equals(alice) && !players.isGuest(player)) {
                news.markSeen(player, SPORT);
            }
        }
        // Alice's card as it was before the latest match (oldest first): the others and their ratings.
        UUID latest = scored.getLast().id();
        UUID before = scored.get(scored.size() - 2).id();
        int ratingsBefore = (int) ratings.findByRatedIdAndSportCode(alice, SPORT).stream()
                .map(PlayerRating::getMatchId)
                .filter(matchId -> !matchId.equals(latest))
                .count();
        CardView aliceView = new CardView(alice, SPORT);
        aliceView.seen(Instant.now().minus(Duration.ofDays(7)), ratingsBefore, before);
        views.save(aliceView);
        log.info("Seeded demo card views: Alice has a new card to discover");
    }
}
