import { Redirect, useLocalSearchParams } from 'expo-router';

/**
 * The addresses "Historique" and "Badges" had as pages of their own (#37, #56): they open "Mon
 * Pack" at that section now, with the rest of the link (`period`, `focus`...).
 */
export function PackHistoryRedirect() {
  const params = useLocalSearchParams<Record<string, string>>();
  return <Redirect href={{ pathname: '/card', params: { ...params, section: 'history' } }} />;
}

export function PackBadgesRedirect() {
  const params = useLocalSearchParams<Record<string, string>>();
  return <Redirect href={{ pathname: '/card', params: { ...params, section: 'badges' } }} />;
}
