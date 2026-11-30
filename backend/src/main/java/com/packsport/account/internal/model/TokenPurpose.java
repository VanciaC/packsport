package com.packsport.account.internal.model;

/** What a single-use token sent by email allows. */
public enum TokenPurpose {
    /** Proves the player owns the email (US-01). */
    CONFIRM_EMAIL,
    /** Lets the player choose a new password (US-02). */
    RESET_PASSWORD
}
