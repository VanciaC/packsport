import { useMutation } from '@tanstack/react-query';

import { api } from '@/shared/api/client';

/** Sends a new confirmation email to the logged-in player (US-01). Resolves true when sent. */
export function useResendConfirmation() {
  return useMutation({
    mutationFn: async () => (await api.POST('/api/auth/confirm-email/resend')).response.ok,
  });
}
