package com.packsport.rating.internal.service;

import com.packsport.rating.RatingNews;
import com.packsport.rating.internal.model.CardView;
import com.packsport.rating.internal.repository.CardViewRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Objects;
import java.util.Optional;
import java.util.UUID;

/**
 * US-59 (#188): what reached a player's card since they last looked at it. Compares what the
 * card holds now ({@link PlayerCardService#content}) with what it held at the last look
 * ({@link CardView}). Counting ratings rather than dating them also catches a match that just
 * unlocked (RG-04): its ratings were given earlier, but the card only counts them now.
 */
@Service
@Transactional(readOnly = true)
public class CardNewsService {

    private final PlayerCardService cards;
    private final CardViewRepository views;

    public CardNewsService(PlayerCardService cards, CardViewRepository views) {
        this.cards = cards;
        this.views = views;
    }

    /**
     * @param newRatings   ratings counted since the last look (all of them if never looked)
     * @param newMatchCard whether "Dernier match" shows another match than at the last look, with
     *                     its overall rating (#342): the app shows it face down until the player
     *                     turns it over. A match short of raters is not one yet: nothing to reveal
     */
    public record CardNews(int newRatings, boolean newMatchCard) {
    }

    /** @return empty if no player has this id */
    public Optional<CardNews> news(UUID playerId, String sportCode) {
        return news(playerId, sportCode, Instant.now());
    }

    Optional<CardNews> news(UUID playerId, String sportCode, Instant now) {
        return cards.content(playerId, sportCode, now).map(content -> {
            Optional<CardView> view = views.findById(new CardView.Key(playerId, sportCode));
            int seenCount = view.map(CardView::getSeenRatingCount).orElse(0);
            UUID seenMatch = view.map(CardView::getLastMatchId).orElse(null);
            return new CardNews(
                    // A withdrawn rating can make the count go down: nothing new then.
                    Math.max(0, content.ratingCount() - seenCount),
                    content.lastMatchId() != null && !Objects.equals(content.lastMatchId(), seenMatch));
        });
    }

    /** #382: the same, with what the notification module needs to push each change once. */
    public Optional<RatingNews.CardChange> change(UUID playerId, String sportCode, Instant now) {
        return cards.content(playerId, sportCode, now).map(content -> {
            Optional<CardView> view = views.findById(new CardView.Key(playerId, sportCode));
            int seenCount = view.map(CardView::getSeenRatingCount).orElse(0);
            UUID seenMatch = view.map(CardView::getLastMatchId).orElse(null);
            boolean newMatch = content.lastMatchId() != null && !Objects.equals(content.lastMatchId(), seenMatch);
            return new RatingNews.CardChange(newMatch ? content.lastMatchId() : null,
                    Math.max(0, content.ratingCount() - seenCount), seenCount);
        });
    }

    /**
     * The player looked at their card: what it holds now is no longer news.
     *
     * @return false if no player has this id
     */
    @Transactional
    public boolean markSeen(UUID playerId, String sportCode) {
        return markSeen(playerId, sportCode, Instant.now());
    }

    @Transactional
    boolean markSeen(UUID playerId, String sportCode, Instant now) {
        return cards.content(playerId, sportCode, now).map(content -> {
            CardView view = views.findById(new CardView.Key(playerId, sportCode))
                    .orElseGet(() -> new CardView(playerId, sportCode));
            // #342: while "Dernier match" waits for raters, the card revealed last stays the one seen.
            UUID lastMatch = content.lastMatchId() != null ? content.lastMatchId() : view.getLastMatchId();
            view.seen(now, content.ratingCount(), lastMatch);
            views.save(view);
            return true;
        }).orElse(false);
    }
}
