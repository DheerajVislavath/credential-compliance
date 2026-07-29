# Credentialing Compliance — Take-Home Assessment

Healthcare facilities must verify that every clinician's credentials (licenses,
certifications, background checks) are current. Our credentialing API exposes
clinicians and their credentials. Your job is to build the reporting layer on top of it.

**Time expectation:** ~60 minutes.
**Language:** TypeScript on Node.js (Node 18+ required for native `fetch`).

---

## Setup

```bash
npm install
npm run server     # terminal 1 — starts the API on http://localhost:4100
npm test           # terminal 2 — runs the spec (all failing at first)
```

Explore the API before you write code:

```bash
curl -s "http://localhost:4100/clinicians" | head -40
curl -s "http://localhost:4100/clinicians/1/credentials"
```

---

## The API

### `GET /clinicians?cursor=<string>&limit=<n>`

```json
{ "items": [ { "id": 1, "firstName": "Ava", "lastName": "Nkemdi", "state": "NC", "role": "RN" } ],
  "nextCursor": "MjU", "total": 57 }
```

Cursor-paginated. Omit `cursor` for the first page. `nextCursor` is `null` on the last page.
Treat the cursor as an opaque token — pass it back exactly as received.

**This endpoint returns `429 Too Many Requests` on roughly 1 in 6 requests.** It sends a
`Retry-After` header. Your client must survive this.

### `GET /clinicians/:id/credentials`

```json
[ { "clinicianId": 1, "type": "RN License", "issuedOn": "2025-07-02", "expiresOn": "2026-07-02" } ]
```

Returns a **bare array**, not an envelope. Returns `404` for an unknown clinician.
This endpoint is slow (~40ms each) — fetching all of them serially is too slow to pass the tests.

---

## Your tasks

Implement the four exported functions in `src/compliance.ts`. Full requirements are in the
doc comments there; summarised:

| # | Function | What it does |
|---|---|---|
| 1 | `fetchAllClinicians()` | Follow the cursor to fetch all clinicians. Retry 429s. |
| 2 | `fetchCredentials(id)` | Fetch one clinician's credentials. Throw `ApiError(404)` for unknown ids; don't retry 404s. |
| 3 | `getExpiringCredentials(referenceDate, withinDays)` | Credentials expiring in `[0, withinDays]` days, inclusive, joined to clinician names, sorted. |
| 4 | `getStateCompliance(referenceDate)` | Per-state count of clinicians holding at least one expired credential, with rate, sorted. |

Do not modify `src/server.ts` or `tests/compliance.test.ts`.

---

## What we look for

- **Correctness** — `npm test` passes.
- **Typing** — no `any`; `npm run typecheck` is clean.
- **Structure** — HTTP concerns separated from data-shaping logic. Pure functions where possible.
- **Resilience** — retries for transient failures, no retries for permanent ones.
- **Concurrency judgment** — parallel where the work is independent, bounded so we don't hammer the API.
- **Edge cases** — empty results, inclusive bounds, pagination boundaries.

## Submitting

Commit your work in logical increments and push your branch.

```bash
git add -A
git commit -m "Implement clinician fetching with cursor pagination"
git push origin <your-branch>
```
