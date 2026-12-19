/**
 * Public API of the match feature: "Mes matchs", "Enregistrer un match" (#32, #33) and the
 * challenges between teams (US-53).
 */
export { matchKeys, useMatchFollowUps, useMyMatches, type MyMatch } from './api/useMyMatches';
export { useSeeMatchNews } from './api/useMatchSheet';
export { MatchCard } from './components/MatchCard';
export { followUpCount, type FollowUps, type MatchRef } from './model/followUps';
export { useMatchInvitations } from './api/useMatchInvitations';
export { useOpponentRequests } from './api/useOpponentRequests';
export { useScoreContests } from './api/useScoreContests';
export { ChallengeScreen } from './screens/ChallengeScreen';
export { MatchesScreen } from './screens/MatchesScreen';
export { MatchScreen } from './screens/MatchScreen';
export { NewMatchScreen } from './screens/NewMatchScreen';
