package com.packsport.cosmetic.internal.model;

import com.packsport.player.CardLooks.CardLook;

import java.util.function.Function;

/** The pieces of a card's look: the player picks one of each. */
public enum RewardKind {
    BACKGROUND(CardLook::background),
    FRAME(CardLook::frame),
    /** The colour of the whole card: the overall rating, the best category, the frame, the aura. */
    ACCENT(CardLook::accent),
    /** The light around the card (#317), each with its own movement. */
    AURA(CardLook::aura),
    RATING_SHAPE(CardLook::ratingShape),
    RATING_STYLE(CardLook::ratingStyle),
    /** The number of the overall rating (#336). */
    RATING_NUMBER(CardLook::ratingNumber);

    private final Function<CardLook, String> piece;

    RewardKind(Function<CardLook, String> piece) {
        this.piece = piece;
    }

    /** The code of the piece of this kind in a look. */
    public String in(CardLook look) {
        return piece.apply(look);
    }
}
