/**
 * InternalRequest is the internal representation of a single API call,
 * built by each feature file and consumed by GaianClient.execute.
 * Feature files only ever need to set method, endpoint, and (when
 * there's a body or query to send) params.
 */
export interface InternalRequest {
  /** HTTP method, e.g. "GET" / "POST" / "PATCH". */
  method: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  /** Request path, e.g. "/api/v2/users/123" — not a full URL. */
  endpoint: string;
  /**
   * Request body (for non-GET methods) or query parameters (for GET,
   * via buildQuery). Leave undefined when there's nothing to send.
   * Must be a plain, JSON-serializable object.
   */
  params?: Record<string, unknown>;
  /**
   * When true, skips HMAC signing entirely. Every current v2 endpoint
   * requires signing, so this should stay unset/false unless a future
   * public (unauthenticated) endpoint needs it.
   */
  public?: boolean;
}

/**
 * Builds a GET query string from params, sorted by key (matching Go's
 * url.Values.Encode(), which the server-side signature verification
 * assumes). Keys with undefined/null/empty-string values are omitted,
 * mirroring the source structs' `omitempty` json tags.
 */
export function buildQuery(params?: Record<string, unknown>): string {
  if (!params) return '';

  const entries = Object.entries(params).filter(
    ([, v]) => v !== undefined && v !== null && v !== '',
  );
  if (entries.length === 0) return '';

  entries.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));

  const query = new URLSearchParams();
  for (const [key, value] of entries) {
    query.set(key, String(value));
  }
  return query.toString();
}

/**
 * Copies params without the listed keys whose value is the empty string.
 * Other values, including false and 0, are kept.
 *
 * @internal
 */
export function omitEmptyStrings(params: object, keys: readonly string[]): Record<string, unknown> {
  const out: Record<string, unknown> = { ...params };
  for (const key of keys) {
    if (out[key] === '') delete out[key];
  }
  return out;
}
