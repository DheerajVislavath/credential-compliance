import { resolve } from "path";
/**
 * compliance.ts — IMPLEMENT THE FUNCTIONS IN THIS FILE.
 *
 * Everything is stubbed with `throw new Error("Not implemented")`.
 * Read README.md for the requirements, then make `npm test` pass.
 *
 * You may add helper functions, extra files, or types as you see fit.
 * Do not modify src/server.ts or the test files.
 */
import type {
  Clinician,
  Credential,
  ExpiringCredential,
  StateComplianceRow,
  Paginated,
  CursorResponse
} from "./types.js";

export const BASE_URL = process.env.API_BASE_URL ?? "http://localhost:4100";

/**
 * Error type you should throw for non-2xx responses.
 * (Already written for you — use it.)
 */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new ApiError(response.status, `Request failed: ${response.status}`)
  }
  return (await response.json()) as T;
}

export async function fetchWithRetry<T>(
  url: string,
  maxRetries = 3,
  baseDelayMs = 200
  ): Promise<T> {
    let lastError: unknown;
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        return await fetchJson<T>(url);
      } catch(error) {
        lastError = error;
        const retry = error instanceof ApiError && (error.status === 429 || error.status >= 500)
        if (!retry || attempt === maxRetries) throw error;
        const delay = baseDelayMs * 2 ** attempt;
        await sleep(delay);
      }
    }
    throw lastError;
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

// page-number style

// cursor style — same loop, carry a string
// page-number style


export async function fetchAll<T>(
  urlFor: (cursor: string | null) => string,
): Promise<T[]> {
  const all: T[] = [];
  let cursor: string | null = null;

  do {
    const res: CursorResponse<T> = await fetchWithRetry(urlFor(cursor));
    all.push(...res.items);
    cursor = res.nextCursor;
  } while (cursor !== null);

  return all;
}

// cursor style — same loop, carry a string


/**
 * TASK 1 — Fetch every clinician.
 *
 * The list endpoint is cursor-paginated:
 *   GET /clinicians            → { items, nextCursor, total }
 *   GET /clinicians?cursor=XYZ → next page; nextCursor is null on the last page
 *
 * It also returns 429 on roughly 1 in 6 requests, so this must retry.
 * Requirements: return all clinicians in API order.
 */
export async function fetchAllClinicians(): Promise<Clinician[]> {
  return fetchAll<Clinician>((cursor) =>
    cursor === null
      ? `${BASE_URL}/clinicians`
      : `${BASE_URL}/clinicians?cursor=${encodeURIComponent(cursor)}`,
  );
}

/**
 * TASK 2 — Fetch one clinician's credentials.
 *
 *   GET /clinicians/:id/credentials → Credential[]   (a bare array, not an envelope)
 *
 * Requirements:
 *   - Return the array on success.
 *   - Throw an ApiError with status 404 if the clinician does not exist.
 *   - Do NOT retry a 404 (it will never succeed).
 */
export async function fetchCredentials(clinicianId: number): Promise<Credential[]> {
  throw new Error("Not implemented");
}


/**
 * TASK 3 — Find credentials expiring soon.
 *
 * For every clinician, collect credentials whose expiry falls between the
 * reference date and `withinDays` after it, INCLUSIVE on both ends.
 * Already-expired credentials are excluded.
 *
 * Requirements:
 *   - `daysUntilExpiry` = whole days from referenceDate to expiresOn (>= 0).
 *   - `clinicianName` = "firstName lastName".
 *   - Sort by daysUntilExpiry ascending, then clinicianId ascending.
 *   - The credentials endpoint is slow. Fetching all 57 serially takes >2s.
 *     Fetch concurrently, but in bounded batches — do not fire 57 at once.
 *
 * @param referenceDate ISO date, e.g. "2026-08-01"
 * @param withinDays    e.g. 30
 */
export async function getExpiringCredentials(
  referenceDate: string,
  withinDays: number,
): Promise<ExpiringCredential[]> {
  throw new Error("Not implemented");
}

/**
 * TASK 4 — Per-state compliance report.
 *
 * A clinician is NON-COMPLIANT if they hold at least one credential that has
 * already expired as of the reference date.
 *
 * Requirements:
 *   - One row per state that has at least one clinician.
 *   - nonComplianceRate = nonCompliantCount / clinicianCount, rounded to 3 dp.
 *   - Sort by nonComplianceRate descending, then state name ascending (A–Z).
 */
export async function getStateCompliance(
  referenceDate: string,
): Promise<StateComplianceRow[]> {
  throw new Error("Not implemented");
}
