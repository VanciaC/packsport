package com.packsport.team.internal.web;

import jakarta.validation.constraints.NotNull;

import java.util.UUID;

/** The member the captain hands the armband over to (US-10). */
record HandOverRequest(@NotNull UUID playerId) {
}
