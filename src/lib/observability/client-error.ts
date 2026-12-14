/**
 * Bounding what an unauthenticated error report may carry.
 *
 * The endpoint is open on purpose (an error boundary often fires precisely
 * when auth is broken), so everything it accepts has to be capped before it
 * is parsed, not after. Pure so the limits can be tested.
 */

/** A real report is a message, a digest and a path: well under 2 KB. */
export const MAX_REPORT_BYTES = 4096;

export interface ClientErrorReport {
  message?: string;
  digest?: string;
  route?: string;
}

const clip = (value: unknown, max: number) =>
  typeof value === "string" ? value.slice(0, max) : undefined;

/**
 * `null` for anything oversized, unparseable or not an object. Callers drop
 * those silently — a malformed report is not worth an error of its own.
 */
export function readClientError(raw: string): ClientErrorReport | null {
  // Length in UTF-16 units under-counts bytes for non-ASCII, so the bound is
  // on UTF-8 bytes, which is what actually crossed the wire.
  if (new TextEncoder().encode(raw).length > MAX_REPORT_BYTES) return null;

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) return null;

  const record = body as Record<string, unknown>;
  return {
    message: clip(record.message, 500),
    digest: clip(record.digest, 100),
    route: clip(record.route, 200),
  };
}
