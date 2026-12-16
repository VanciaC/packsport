package com.packsport.cosmetic.internal.service;

import com.packsport.cosmetic.internal.model.PlayerFavouriteCard;

/** The player already keeps as many cards as they can: one has to go first. */
public class TooManyFavouriteCardsException extends RuntimeException {

    public TooManyFavouriteCardsException() {
        super("You can keep " + PlayerFavouriteCard.MAX + " cards: remove one first");
    }
}
