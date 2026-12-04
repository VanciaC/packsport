package com.packsport.team.internal.model;

/**
 * Role of a player in a team (US-10). A team has one captain, who may hand the armband over.
 */
public enum TeamRole {
    /**
     * The only one who names or demotes the managers, hands the armband over and deletes the
     * team; manages it like a manager otherwise.
     */
    CAPTAIN,
    /** A "responsable": manages the team with the captain (members, invitations, crest, name, colour). */
    MANAGER,
    MEMBER;

    /** Captain or manager: runs the team. */
    public boolean manages() {
        return this != MEMBER;
    }
}
