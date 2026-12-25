# Overview Tells the Truth Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The staff Overview never says "nothing here" when a load failed or was refused, and its counts stay right as data grows.

**Architecture:** Two small pure modules (page reading, overview figures) hold the rules and carry the tests. The two Overview server components call them and pass failures to `SummaryTable`'s existing `error` prop. No backend change.

**Tech Stack:** Next.js 15.4 server components, TypeScript, Vitest (node environment, no component rendering).

**Spec:** `docs/superpowers/specs/2026-12-25-staff-app-redesign-design.md`, section "Stage 0"

## Global Constraints

- Work on a new branch `fix/overview-truth` from `staging`, in its own worktree. Stage files by path; other sessions share this checkout.
- Failure copy, exactly: `Could not load this list. Reload to try again.`
- Expiring means `status=active` and `expiringBefore` = today + 30 days in the location's time zone.
- Counts come from the API's total (`meta.totalItems`), never from the length of a page.
- Outstanding is `sent` invoices, net of payments and credit notes.
- API page size limit is 100.
- Never run `npm run build` while `next dev` runs on the same checkout.
- Do not redesign the page here; stage 2 replaces it.

## Review Focus

1. A staff user, refused by an endpoint: that list shows the failure copy and the others still render (Task 2, `loadOrNull`).
2. An expired session: still redirects to login, never becomes a list error (Task 2).
3. More than 100 sent invoices or uninvoiced charges: all are counted (Task 1).
4. A credit note among sent invoices: lowers Outstanding (Task 1).
5. Late evening in Tunis, when UTC is a different day: "in 30 days" uses the Tunis date (Task 1).

---

### Task 1: Rules for pages and figures

**Files:**
- Create: `lib/all-pages.ts`, `lib/all-pages.test.ts`
- Create: `app/dashboard/overview/figures.ts`, `app/dashboard/overview/figures.test.ts`

**Interfaces:**
- Consumes: `pageResult<T>(response: unknown): { results: T[]; total: number }` from `@/lib/search-params`
- Produces:
  - `allPages<T>(load: (page: { limit: number; offset: number }) => Promise<unknown>, maxPages?: number): Promise<T[]>` (page size 100, `maxPages` default 50)
  - `outstandingOf(invoices: Pick<InvoiceDto, "totalTtc" | "paid">[]): number`
  - `expiringBefore(timeZone: string, now?: Date): string` returning `YYYY-MM-DD`

- [ ] **Step 1: Write the failing tests**

`lib/all-pages.test.ts`:

```ts
import { describe, expect, it, vi } from "vitest"
import { allPages } from "@/lib/all-pages"

const source = (count: number) =>
  vi.fn(async ({ limit, offset }: { limit: number; offset: number }) => ({
    results: Array.from({ length: count }, (_, i) => i).slice(offset, offset + limit),
    meta: { totalItems: count },
  }))

describe("allPages", () => {
  it("reads past the first hundred", async () => {
    const load = source(250)
    expect(await allPages<number>(load)).toHaveLength(250)
    expect(load.mock.calls.map(([page]) => page)).toEqual([
      { limit: 100, offset: 0 },
      { limit: 100, offset: 100 },
      { limit: 100, offset: 200 },
    ])
  })

  it("asks once when everything fits", async () => {
    const load = source(100)
    await allPages(load)
    expect(load).toHaveBeenCalledTimes(1)
  })

  it("stops on an empty page even if the total says more", async () => {
    const load = vi.fn(async () => ({ results: [], meta: { totalItems: 5 } }))
    expect(await allPages(load)).toEqual([])
    expect(load).toHaveBeenCalledTimes(1)
  })

  it("refuses to return a partial list", async () => {
    await expect(allPages(source(300), 2)).rejects.toThrow("more than 2 pages")
  })
})
```

`app/dashboard/overview/figures.test.ts`:

```ts
import { describe, expect, it } from "vitest"
import { expiringBefore, outstandingOf } from "./figures"

describe("outstandingOf", () => {
  it("subtracts payments and credit notes", () => {
    expect(
      outstandingOf([
        { totalTtc: 1000, paid: 400 },
        { totalTtc: -100, paid: 0 },
      ]),
    ).toBe(500)
  })

  it("does not leak floating point noise", () => {
    expect(outstandingOf([{ totalTtc: 0.1, paid: 0 }, { totalTtc: 0.2, paid: 0 }])).toBe(0.3)
  })

  it("is zero with no invoices", () => {
    expect(outstandingOf([])).toBe(0)
  })
})

describe("expiringBefore", () => {
  it("adds 30 days to the location's own date", () => {
    // 23:30 UTC on the 25th is already the 26th in Tunis (UTC+1).
    const now = new Date("2026-12-25T23:30:00Z")
    expect(expiringBefore("Africa/Tunis", now)).toBe("2027-01-25")
    expect(expiringBefore("UTC", now)).toBe("2027-01-24")
  })
})
```

- [ ] **Step 2: Run them and see them fail**

Run: `npx vitest run lib/all-pages.test.ts app/dashboard/overview/figures.test.ts`
Expected: FAIL, both modules cannot be resolved.

- [ ] **Step 3: Implement both modules** with the signatures above. `allPages` loads sequentially until it holds `total` rows or gets an empty page, and throws an `Error` containing `more than <maxPages> pages` rather than returning part of a list. Money rounds to 3 decimals. `expiringBefore` takes the zone's calendar date with `Intl.DateTimeFormat("en-CA", { timeZone })`, then adds the days in UTC.

- [ ] **Step 4: Run the tests again.** Same command. Expected: PASS, 8 tests.

- [ ] **Step 5: Commit**

```bash
git add lib/all-pages.ts lib/all-pages.test.ts app/dashboard/overview/figures.ts app/dashboard/overview/figures.test.ts
git commit -m "feat(overview): read whole lists and net credit notes"
```

### Task 2: Overview shows failures and true counts

**Files:**
- Create: `lib/auth/load-or-null.ts`, `lib/auth/load-or-null.test.ts`
- Modify: `app/dashboard/overview/attention-lists.tsx`
- Modify: `app/dashboard/overview/overview-stats.tsx`

**Interfaces:**
- Consumes: `allPages`, `outstandingOf`, `expiringBefore` from Task 1; `escalateAuthError(error)` and `ForbiddenError` from `@/lib/auth/api-auth`; `SummaryTable`'s `error?: string | null`
- Produces: `loadOrNull<T>(what: string, load: Promise<T>): Promise<T | null>`

- [ ] **Step 1: Write the failing test** `lib/auth/load-or-null.test.ts`

```ts
import { describe, expect, it, vi } from "vitest"
import { ForbiddenError, SessionExpiredError } from "@/lib/auth/api-auth"
import { loadOrNull } from "@/lib/auth/load-or-null"

vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`redirect ${url}`)
  },
}))

describe("loadOrNull", () => {
  it("passes a result through", async () => {
    expect(await loadOrNull("x", Promise.resolve(3))).toBe(3)
  })

  it("is null when the endpoint fails or refuses", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {})
    expect(await loadOrNull("x", Promise.reject(new Error("500")))).toBeNull()
    expect(await loadOrNull("x", Promise.reject(new ForbiddenError()))).toBeNull()
  })

  it("still sends an expired session to login", async () => {
    await expect(
      loadOrNull("x", Promise.reject(new SessionExpiredError())),
    ).rejects.toThrow("redirect /auth/login")
  })
})
```

- [ ] **Step 2: Run it.** `npx vitest run lib/auth/load-or-null.test.ts`. Expected: FAIL, module cannot be resolved.

- [ ] **Step 3: Implement `loadOrNull`.** On rejection: for anything but a `ForbiddenError`, call `escalateAuthError(error)`; then `console.warn` with `Failed to load ${what}` and return null. (`escalateAuthError` rethrows `ForbiddenError`, which would take the whole page down.)

- [ ] **Step 4: Run it again.** Expected: PASS, 3 tests.

- [ ] **Step 5: Change `attention-lists.tsx`.** Await `primaryTimeZone()` first, then load everything else in parallel through `loadOrNull`:

| List | Call | Count shown |
|---|---|---|
| On site now | unchanged call | unchanged; no subtitle when null |
| Awaiting confirmation | `getListBookings({ limit: 10, offset: 0, sort: "DESC", sortBy: "createdAt", status: "pending" })` | `${total} to review` from `pageResult().total` |
| Expiring | `allPages` over `getListMemberships({ ..., sort: "ASC", status: "active", expiringBefore: expiringBefore(timeZone) })`, sorted by `endsAt`, first 10 shown (the API sorts by creation date) | `${rows} ending` when above 0 |
| Uninvoiced | `allPages` over `getListCharges({ ..., sort: "DESC", uninvoiced: true })` | existing amount text |

Expiring rows are `[membership.name, membership.member?.fullName || membership.company?.name || "Unnamed customer", formatCalendarDate(membership.endsAt)]`. Every table gets `error={page === null ? LOAD_FAILED : null}` with `const LOAD_FAILED = "Could not load this list. Reload to try again."`. Remove the `getAnalyticsMemberships` import and the client-side pending filter and sort.

- [ ] **Step 6: Change `overview-stats.tsx`.** Load through `loadOrNull`. Pending count is `total` of `getListBookings({ limit: 1, offset: 0, sort: "ASC", status: "pending" })`. Outstanding is `outstandingOf(await allPages<InvoiceDto>((page) => getListInvoices({ ...page, sort: "DESC", status: "sent" })))`. Footer reads `1 booking awaiting confirmation` or `N bookings awaiting confirmation`. A null figure stays `-`.

- [ ] **Step 7: Check everything**

Run: `npm test && npx tsc --noEmit && npm run lint`
Expected: all pass, with 11 more tests than before (40 before this plan).

- [ ] **Step 8: Look at it in a browser.** Run the platform on a free port against the local backend. Sign in as `staff@hscowork.com`, then as `admin@hscowork.com` (seeded dev password). As both: expiring lists the same memberships, and pending matches the Pending tab on Bookings. Then stop only the platform you started, restart it with `HS_API_BASE_URL` pointing at an unused port, and confirm that no list claims to be empty.

- [ ] **Step 9: Commit**

```bash
git add lib/auth/load-or-null.ts lib/auth/load-or-null.test.ts app/dashboard/overview/attention-lists.tsx app/dashboard/overview/overview-stats.tsx
git commit -m "fix(overview): say when a list failed and count from the API's totals"
```

## Known limit

"On site now" still reads the latest 100 check-ins, because the API has no filter for open ones. Stage 1 adds `open=true`.
