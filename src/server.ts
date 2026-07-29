/**
 * Mock Credentialing API. Do not modify this file.
 *
 * Endpoints
 *   GET /clinicians?cursor=<string>&limit=<n>
 *       → { items: Clinician[], nextCursor: string | null, total: number }
 *
 *   GET /clinicians/:id/credentials
 *       → Credential[]            (bare array, no envelope)
 *       → 404 { error } if the clinician does not exist
 *
 * Behaviour notes
 *   - The list endpoint returns 429 (with Retry-After) on roughly 1 in 6 requests.
 *   - The credentials endpoint is slow (~40ms) — fetching 57 of them serially is noticeably
 *     slower than fetching them concurrently.
 */
import http from "node:http";

const LIMIT_DEFAULT = 25;
const FLAKY_RATE = 1 / 6;
const CREDENTIAL_LATENCY_MS = 40;

const STATES = ["NC", "CA", "TX", "NY"] as const;
const ROLES = ["RN", "LVN", "CNA"] as const;
const CRED_TYPES = ["RN License", "CPR Certification", "TB Test", "Background Check"] as const;
const FIRST = ["Ava", "Ben", "Cara", "Dev", "Elena", "Femi", "Gita", "Hugo", "Iris", "Jonas"];
const LAST = ["Nkemdi", "Okafor", "Patel", "Quinn", "Rivera", "Sato", "Tran", "Ueda"];

interface Clinician {
  id: number;
  firstName: string;
  lastName: string;
  state: string;
  role: string;
}

interface Credential {
  clinicianId: number;
  type: string;
  issuedOn: string;
  expiresOn: string;
}

/** 57 clinicians, generated deterministically — same data on every run. */
const CLINICIANS: Clinician[] = Array.from({ length: 57 }, (_, i) => ({
  id: i + 1,
  firstName: FIRST[i % FIRST.length],
  lastName: LAST[i % LAST.length],
  state: STATES[i % STATES.length],
  role: ROLES[i % ROLES.length],
}));

/**
 * Credentials are anchored to 2026-08-01. Offsets run from -30 to +89 days,
 * so the data contains already-expired, expiring-soon, and long-valid credentials.
 */
const ANCHOR_MS = Date.UTC(2026, 7, 1);
const DAY_MS = 86_400_000;

const CREDENTIALS: Credential[] = CLINICIANS.flatMap((c) => {
  const i = c.id - 1;
  const count = (i % 3) + 1;
  return Array.from({ length: count }, (_, j) => {
    const offsetDays = ((i * 7 + j * 13) % 120) - 30;
    const expires = new Date(ANCHOR_MS + offsetDays * DAY_MS);
    const issued = new Date(expires.getTime() - 365 * DAY_MS);
    return {
      clinicianId: c.id,
      type: CRED_TYPES[(i + j) % CRED_TYPES.length],
      issuedOn: issued.toISOString().slice(0, 10),
      expiresOn: expires.toISOString().slice(0, 10),
    };
  });
});

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", `http://${req.headers.host}`);
  res.setHeader("Content-Type", "application/json");

  if (req.method !== "GET") {
    res.statusCode = 405;
    res.end(JSON.stringify({ error: "Method not allowed" }));
    return;
  }

  // ---- GET /clinicians -----------------------------------------------------
  if (url.pathname === "/clinicians") {
    if (Math.random() < FLAKY_RATE) {
      res.statusCode = 429;
      res.setHeader("Retry-After", "1");
      res.end(JSON.stringify({ error: "Too Many Requests" }));
      return;
    }

    const rawLimit = Number(url.searchParams.get("limit") ?? LIMIT_DEFAULT);
    const limit = Number.isInteger(rawLimit) && rawLimit > 0 && rawLimit <= 100
      ? rawLimit
      : LIMIT_DEFAULT;

    // The cursor is an opaque token to the client; here it encodes an offset.
    const cursorParam = url.searchParams.get("cursor");
    let offset = 0;
    if (cursorParam !== null) {
      const decoded = Number(Buffer.from(cursorParam, "base64url").toString("utf8"));
      if (!Number.isInteger(decoded) || decoded < 0) {
        res.statusCode = 400;
        res.end(JSON.stringify({ error: "Malformed cursor" }));
        return;
      }
      offset = decoded;
    }

    const items = CLINICIANS.slice(offset, offset + limit);
    const nextOffset = offset + limit;
    const nextCursor =
      nextOffset < CLINICIANS.length
        ? Buffer.from(String(nextOffset), "utf8").toString("base64url")
        : null;

    res.end(JSON.stringify({ items, nextCursor, total: CLINICIANS.length }));
    return;
  }

  // ---- GET /clinicians/:id/credentials ------------------------------------
  const match = url.pathname.match(/^\/clinicians\/(\d+)\/credentials$/);
  if (match) {
    await sleep(CREDENTIAL_LATENCY_MS);
    const id = Number(match[1]);
    if (!CLINICIANS.some((c) => c.id === id)) {
      res.statusCode = 404;
      res.end(JSON.stringify({ error: `Clinician ${id} not found` }));
      return;
    }
    res.end(JSON.stringify(CREDENTIALS.filter((cr) => cr.clinicianId === id)));
    return;
  }

  res.statusCode = 404;
  res.end(JSON.stringify({ error: "Unknown route" }));
});

const PORT = Number(process.env.PORT ?? 4100);
server.listen(PORT, () => {
  console.log(`Credentialing API listening on http://localhost:${PORT}`);
});
