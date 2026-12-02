package com.packsport.team.internal.web;

import java.util.List;

/**
 * The logged-in player's challenges (US-53).
 *
 * @param received sent to their teams, not answered yet, soonest match first
 * @param sent     sent by their teams, whatever became of them, until a week after kickoff
 */
record ChallengesResponse(List<ChallengeResponse> received, List<ChallengeResponse> sent) {
}
