/**
 * The message of an API error. The API answers errors as RFC 9457 problem details
 * (`{"detail": "..."}`), not described in the OpenAPI yet, hence the loose type.
 */
export function problemDetail(error: unknown): string | undefined {
  if (error && typeof error === 'object' && 'detail' in error && typeof error.detail === 'string') {
    return error.detail;
  }
  return undefined;
}
