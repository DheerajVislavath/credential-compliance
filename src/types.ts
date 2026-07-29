/**
 * Domain types. These are provided for you — no changes needed.
 */

export interface Clinician {
  id: number;
  firstName: string;
  lastName: string;
  state: string;
  role: string;
}

export interface Credential {
  clinicianId: number;
  type: string;
  /** Date only, e.g. "2025-08-01" */
  issuedOn: string;
  /** Date only, e.g. "2026-09-14" */
  expiresOn: string;
}

/** A credential joined to the clinician who holds it. */
export interface ExpiringCredential {
  clinicianId: number;
  clinicianName: string;
  type: string;
  expiresOn: string;
  /** Whole days from the reference date until expiry. Always >= 0. */
  daysUntilExpiry: number;
}

/** One row of the per-state compliance report. */
export interface StateComplianceRow {
  state: string;
  clinicianCount: number;
  /** Clinicians holding at least one already-expired credential. */
  nonCompliantCount: number;
  /** nonCompliantCount / clinicianCount, rounded to 3 decimal places. */
  nonComplianceRate: number;
}

export interface Paginated<T> {
  data: T[];
  nextPage: number | null;   // null on last page
  totalCount: number;
}


export interface CursorResponse<T> {
  items: T[];
  nextCursor: string | null;
}