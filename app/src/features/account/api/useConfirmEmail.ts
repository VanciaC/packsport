import { useQuery } from '@tanstack/react-query';

import { problemDetail } from '@/shared/api/problem';
import { publicApi } from '@/shared/api/client';

import { accountKeys } from './queryKeys';

export type EmailConfirmation = { confirmed: true } | { confirmed: false; message: string };

/**
 * Sends the token of a confirmation link to the API (US-01), once, as soon as the screen opens.
 * A query rather than a mutation: the cache under the token's key makes sure a re-render
 * (or React's double effects in development) never sends the single-use token twice.
 */
export function useConfirmEmail(token: string | undefined) {
  return useQuery({
    queryKey: accountKeys.emailConfirmation(token ?? ''),
    enabled: Boolean(token),
    staleTime: Infinity,
    retry: false,
    queryFn: async (): Promise<EmailConfirmation> => {
      const { response, error } = await publicApi.POST('/api/auth/confirm-email', {
        body: { token: token ?? '' },
      });
      return response.ok
        ? { confirmed: true }
        : {
            confirmed: false,
            message:
              problemDetail(error) ??
              'Ce lien a expiré ou a déjà servi. Demande un nouvel email depuis l’app.',
          };
    },
  });
}
