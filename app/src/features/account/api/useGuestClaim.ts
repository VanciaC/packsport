import { useQuery } from '@tanstack/react-query';

import { publicApi } from '@/shared/api/client';
import type { components } from '@/shared/api/schema';

/** Whose profile a guest's link takes back, and who sent it (US-52). */
export type GuestClaim = components['schemas']['GuestClaimPreview'];

const claimKey = (token: string) => ['account', 'guest-claim', token] as const;

/** The guest a link takes back, without an account. Null when the link no longer works. */
export function useGuestClaim(token: string | null | undefined) {
  return useQuery({
    queryKey: claimKey(token ?? ''),
    enabled: Boolean(token),
    retry: false,
    queryFn: async (): Promise<GuestClaim | null> => {
      const { data, response } = await publicApi.GET('/api/public/guest-claims/{token}', {
        params: { path: { token: token! } },
      });
      if (response.status === 404) return null;
      if (!response.ok) throw new Error(`Guest claim: ${response.status}`);
      return data ?? null;
    },
  });
}
