/**
 * Public API of the team feature (US-07, #86): my teams, the invitations into one, and the
 * challenges between teams (US-53).
 */
export {
  useAcceptChallenge,
  useChallenges,
  useDeclineChallenge,
  useSendChallenge,
  useTeamsByHandle,
  type Challenge,
  type TeamSummary,
} from './api/useChallenges';
export { teamKeys, useMyTeams, useTeamInvitations, type TeamDetails } from './api/useTeams';
export { TeamInvitations } from './components/TeamInvitations';
export { TeamsScreen } from './screens/TeamsScreen';
