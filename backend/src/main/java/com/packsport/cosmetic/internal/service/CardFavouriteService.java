package com.packsport.cosmetic.internal.service;

import com.packsport.badge.BadgeDirectory;
import com.packsport.badge.BadgeDirectory.UnlockedBadge;
import com.packsport.cosmetic.internal.model.CardReward;
import com.packsport.cosmetic.internal.model.PlayerFavouriteCard;
import com.packsport.cosmetic.internal.model.PlayerLikedPiece;
import com.packsport.cosmetic.internal.model.RewardKind;
import com.packsport.cosmetic.internal.repository.PlayerFavouriteCardRepository;
import com.packsport.cosmetic.internal.repository.PlayerLikedPieceRepository;
import com.packsport.player.CardLooks.CardLook;
import com.packsport.sport.SportCatalog;
import com.packsport.sport.UnknownSportException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

/** US-67 (#320): the cards a player composed and keeps, and the pieces they like. */
@Service
public class CardFavouriteService {

    private final BadgeDirectory badges;
    private final PlayerFavouriteCardRepository cards;
    private final PlayerLikedPieceRepository pieces;
    private final SportCatalog sports;

    public CardFavouriteService(BadgeDirectory badges, PlayerFavouriteCardRepository cards,
            PlayerLikedPieceRepository pieces, SportCatalog sports) {
        this.badges = badges;
        this.cards = cards;
        this.pieces = pieces;
        this.sports = sports;
    }

    /** @param titleCode the atout's code, as it was kept: the player may have lost it since */
    public record FavouriteCard(UUID id, CardLook look, String titleCode) {
    }

    public record LikedPiece(RewardKind kind, String code) {
    }

    /** Both latest first. */
    public record Favourites(List<FavouriteCard> cards, List<LikedPiece> pieces) {
    }

    /**
     * The cards can all be put on as they are: a piece that no longer exists or was lost is replaced
     * by the default one. A liked piece that no longer exists is left out.
     */
    @Transactional(readOnly = true)
    public Favourites of(UUID playerId, String sportCode) {
        String sport = activeSport(sportCode);
        List<UnlockedBadge> unlocked = badges.unlocked(playerId, sport);
        return new Favourites(
                cards.findByPlayerIdAndSportCodeOrderByCreatedAtDesc(playerId, sport).stream()
                        .map(card -> new FavouriteCard(card.getId(), OwnedPieces.kept(card.look(), unlocked),
                                card.getTitleCode()))
                        .toList(),
                pieces.findByPlayerIdAndSportCodeOrderByLikedAtDesc(playerId, sport).stream()
                        .filter(piece -> CardReward.find(piece.getKind(), piece.getCode()).isPresent())
                        .map(piece -> new LikedPiece(piece.getKind(), piece.getCode()))
                        .toList());
    }

    /**
     * Keeps a card. The same card kept twice, a double tap, is kept once.
     *
     * @throws UnknownSportException          if the sport is not active
     * @throws InvalidCardLookException       if a piece does not exist or is not unlocked
     * @throws TooManyFavouriteCardsException at {@link PlayerFavouriteCard#MAX} cards
     */
    @Transactional
    public FavouriteCard keep(UUID playerId, String sportCode, CardLook look, String titleCode, Instant now) {
        String sport = activeSport(sportCode);
        OwnedPieces.require(look, badges.unlocked(playerId, sport));
        List<PlayerFavouriteCard> kept = cards.findByPlayerIdAndSportCodeOrderByCreatedAtDesc(playerId, sport);
        PlayerFavouriteCard card = kept.stream().filter(candidate -> candidate.is(look, titleCode)).findFirst()
                .orElseGet(() -> {
                    if (kept.size() >= PlayerFavouriteCard.MAX) {
                        throw new TooManyFavouriteCardsException();
                    }
                    return cards.save(new PlayerFavouriteCard(playerId, sport, look, titleCode, now));
                });
        return new FavouriteCard(card.getId(), card.look(), card.getTitleCode());
    }

    /** Removes a card; one that is not the player's, or already gone, changes nothing. */
    @Transactional
    public void remove(UUID playerId, UUID cardId) {
        cards.findByIdAndPlayerId(cardId, playerId).ifPresent(cards::delete);
    }

    /**
     * Likes a piece, unlocked or not: it may be the one the player is after.
     *
     * @throws UnknownSportException    if the sport is not active
     * @throws InvalidCardLookException if the piece does not exist
     */
    @Transactional
    public void like(UUID playerId, String sportCode, RewardKind kind, String code, Instant now) {
        String sport = activeSport(sportCode);
        if (CardReward.find(kind, code).isEmpty()) {
            throw new InvalidCardLookException("The " + kind.name().toLowerCase() + " " + code + " does not exist");
        }
        if (pieces.findByPlayerIdAndSportCodeAndKindAndCode(playerId, sport, kind, code).isEmpty()) {
            pieces.save(new PlayerLikedPiece(playerId, sport, kind, code, now));
        }
    }

    /** No longer likes a piece; one they did not like changes nothing. */
    @Transactional
    public void unlike(UUID playerId, String sportCode, RewardKind kind, String code) {
        pieces.findByPlayerIdAndSportCodeAndKindAndCode(playerId, activeSport(sportCode), kind, code)
                .ifPresent(pieces::delete);
    }

    private String activeSport(String sportCode) {
        return sports.findActive(sportCode).orElseThrow(() -> new UnknownSportException(sportCode)).code();
    }
}
