/**
 * The tests ARE the spec. Do not modify this file.
 * Start the API first (npm run server), then run: npm test
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  ApiError,
  fetchAllClinicians,
  fetchCredentials,
  getExpiringCredentials,
  getStateCompliance,
} from "../src/compliance.js";

const REF = "2026-08-01";

beforeAll(async () => {
  // Fail fast with a clear message if the API isn't running.
  try {
    await fetch("http://localhost:4100/clinicians");
  } catch {
    throw new Error("API not reachable — run `npm run server` in another terminal first.");
  }
}, 15_000);

describe("Task 1 — fetchAllClinicians", () => {
  it("returns all 57 clinicians across all pages", async () => {
    const clinicians = await fetchAllClinicians();
    expect(clinicians).toHaveLength(57);
  });

  it("preserves API order", async () => {
    const clinicians = await fetchAllClinicians();
    expect(clinicians[0]).toMatchObject({ id: 1, firstName: "Ava", state: "NC" });
    expect(clinicians.at(-1)).toMatchObject({ id: 57, state: "NC", role: "CNA" });
  });

  it("has no duplicate ids (pagination boundary check)", async () => {
    const ids = (await fetchAllClinicians()).map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("Task 2 — fetchCredentials", () => {
  it("returns the credentials for a known clinician", async () => {
    const creds = await fetchCredentials(1);
    expect(creds).toEqual([
      {
        clinicianId: 1,
        type: "RN License",
        issuedOn: "2025-07-02",
        expiresOn: "2026-07-02",
      },
    ]);
  });

  it("throws ApiError with status 404 for an unknown clinician", async () => {
    await expect(fetchCredentials(999)).rejects.toThrowError(ApiError);
    await expect(fetchCredentials(999)).rejects.toMatchObject({ status: 404 });
  });
});

describe("Task 3 — getExpiringCredentials", () => {
  it("finds 30 credentials expiring within 30 days", async () => {
    const result = await getExpiringCredentials(REF, 30);
    expect(result).toHaveLength(30);
  }, 20_000);

  it("returns rows in the specified shape, sorted by daysUntilExpiry then id", async () => {
    const result = await getExpiringCredentials(REF, 30);
    expect(result.slice(0, 3)).toEqual([
      {
        clinicianId: 36,
        clinicianName: "Femi Quinn",
        type: "CPR Certification",
        expiresOn: "2026-08-02",
        daysUntilExpiry: 1,
      },
      {
        clinicianId: 38,
        clinicianName: "Hugo Sato",
        type: "TB Test",
        expiresOn: "2026-08-03",
        daysUntilExpiry: 2,
      },
      {
        clinicianId: 57,
        clinicianName: "Gita Nkemdi",
        type: "RN License",
        expiresOn: "2026-08-03",
        daysUntilExpiry: 2,
      },
    ]);
  }, 20_000);

  it("is inclusive at the upper bound", async () => {
    const within7 = await getExpiringCredentials(REF, 7);
    expect(within7).toHaveLength(8);
    expect(within7.every((r) => r.daysUntilExpiry <= 7)).toBe(true);
  }, 20_000);

  it("excludes already-expired credentials (never negative days)", async () => {
    const result = await getExpiringCredentials(REF, 90);
    expect(result).toHaveLength(83);
    expect(result.every((r) => r.daysUntilExpiry >= 0)).toBe(true);
  }, 20_000);

  it("returns an empty array when withinDays is 0 and nothing expires today", async () => {
    expect(await getExpiringCredentials(REF, 0)).toEqual([]);
  }, 20_000);

  it("completes in under 4 seconds (i.e. fetches concurrently, not serially)", async () => {
    const started = Date.now();
    await getExpiringCredentials(REF, 30);
    expect(Date.now() - started).toBeLessThan(4000);
  }, 20_000);
});

describe("Task 4 — getStateCompliance", () => {
  it("produces one correctly-sorted row per state", async () => {
    const rows = await getStateCompliance(REF);
    expect(rows).toEqual([
      { state: "TX", clinicianCount: 14, nonCompliantCount: 7, nonComplianceRate: 0.5 },
      { state: "NC", clinicianCount: 15, nonCompliantCount: 7, nonComplianceRate: 0.467 },
      { state: "CA", clinicianCount: 14, nonCompliantCount: 5, nonComplianceRate: 0.357 },
      { state: "NY", clinicianCount: 14, nonCompliantCount: 4, nonComplianceRate: 0.286 },
    ]);
  }, 20_000);

  it("counts every clinician exactly once", async () => {
    const rows = await getStateCompliance(REF);
    expect(rows.reduce((sum, r) => sum + r.clinicianCount, 0)).toBe(57);
  }, 20_000);
});

afterAll(() => {
  // nothing to tear down — the server runs in a separate process
});
