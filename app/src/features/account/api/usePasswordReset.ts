import { useMutation } from '@tanstack/react-query';

import { problemDetail } from '@/shared/api/problem';
import { publicApi } from '@/shared/api/client';

/**
 * Asks for a reset link (US-02). The API answers the same whether the email has an account
 * or not, so nobody can probe which emails are registered.
 */
export function useRequestPasswordReset() {
  return useMutation({
    mutationFn: async (email: string) => {
      await publicApi.POST('/api/auth/password-reset', { body: { email } });
    },
  });
}

/** Sets the new password with the token of the reset link. Resolves with an error message, or null. */
export function useResetPassword() {
  return useMutation({
    mutationFn: async ({ token, newPassword }: { token: string; newPassword: string }) => {
      const { response, error } = await publicApi.POST('/api/auth/password-reset/confirm', {
        body: { token, newPassword },
      });
      return response.ok
        ? null
        : (problemDetail(error) ?? 'Ce lien a expiré ou a déjà servi. Demande un nouveau lien.');
    },
  });
}
