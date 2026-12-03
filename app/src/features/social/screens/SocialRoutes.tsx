import { Redirect, useLocalSearchParams, type Href } from 'expo-router';
import type { ReactNode } from 'react';

import { FriendsScreen } from '@/features/friend';
import { TeamsScreen } from '@/features/team';
import { useWideLayout } from '@/shared/ui';

import { SocialScreen } from './SocialScreen';
import type { SocialTab } from '../model/social';

/**
 * The same pages at every width (#233): "/teams" and "/friends" are the sidebar's pages on a wide
 * window, "/social" the phone's tab. A link to one opens the other where it does not exist, the
 * section asked for kept (`focus`, `at`, #232).
 */
function useFocusParams() {
  const { focus, at } = useLocalSearchParams<{ focus?: string; at?: string }>();
  return { ...(focus ? { focus } : {}), ...(at ? { at } : {}) };
}

function OnPhone({ tab, wideScreen }: { tab: SocialTab; wideScreen: ReactNode }) {
  const wide = useWideLayout();
  const params = useFocusParams();
  if (wide) return wideScreen;
  return <Redirect href={{ pathname: '/social', params: { tab, ...params } } as Href} />;
}

export function TeamsRoute() {
  return <OnPhone tab="equipes" wideScreen={<TeamsScreen />} />;
}

export function FriendsRoute() {
  return <OnPhone tab="amis" wideScreen={<FriendsScreen />} />;
}

export function SocialRoute() {
  const wide = useWideLayout();
  const { tab } = useLocalSearchParams<{ tab?: string }>();
  const params = useFocusParams();
  if (!wide) return <SocialScreen />;
  const pathname = tab === 'amis' ? '/friends' : '/teams';
  return <Redirect href={{ pathname, params } as Href} />;
}
