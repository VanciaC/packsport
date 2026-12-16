import { Redirect, useLocalSearchParams, type Href } from 'expo-router';
import type { ReactNode } from 'react';

import { FriendsScreen } from '@/features/friend';
import { InviteFriendToTeam, TeamsScreen } from '@/features/team';
import { useWideLayout } from '@/shared/ui';

import { useFriendRings } from '../api/useFriendRings';
import { SocialScreen } from './SocialScreen';
import type { SocialTab } from '../model/social';

/**
 * The same pages at every width (#233): on a wide window "/teams" and "/friends" are two pages
 * of their own, each with its entry in the sidebar; on a phone "/social" gathers them in one tab.
 * A link to one opens the other where it does not exist, the section asked for kept (`focus`,
 * `at`, #232).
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
  const ringOf = useFriendRings();
  return (
    <OnPhone
      tab="amis"
      wideScreen={
        // The friend feature does not know the teams: the button comes from here.
        <FriendsScreen
          ringOf={ringOf}
          friendAction={(friend, done) => (
            <InviteFriendToTeam friend={friend} onDone={done} size={done ? 'sm' : 'xs'} />
          )}
        />
      }
    />
  );
}

export function SocialRoute() {
  const wide = useWideLayout();
  const { tab } = useLocalSearchParams<{ tab?: string }>();
  const params = useFocusParams();
  if (!wide) return <SocialScreen />;
  const pathname = tab === 'amis' ? '/friends' : '/teams';
  return <Redirect href={{ pathname, params } as Href} />;
}
