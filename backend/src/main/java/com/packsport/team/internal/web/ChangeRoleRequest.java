package com.packsport.team.internal.web;

import com.packsport.team.internal.model.TeamRole;
import jakarta.validation.constraints.NotNull;

/** The captain gives a member a role (US-10): MANAGER ("responsable") or MEMBER. */
record ChangeRoleRequest(@NotNull TeamRole role) {
}
