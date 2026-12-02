package com.packsport.player;

/**
 * #183: a player's sex, for grammatical agreement in the apps ("Notée", "Femme du match").
 * Not defined is null, never a value: the texts then stay masculine.
 */
public enum Sex {
    MAN,
    WOMAN
}
