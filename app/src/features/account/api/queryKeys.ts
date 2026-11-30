/**
 * Cache keys of the account feature, in one place so invalidating them never misses one.
 * TanStack Query caches each answer under its key, like `Cache::remember('key', ...)`.
 */
export const accountKeys = {
  all: ['account'] as const,
  me: () => [...accountKeys.all, 'me'] as const,
  emailConfirmation: (token: string) => [...accountKeys.all, 'email-confirmation', token] as const,
};
