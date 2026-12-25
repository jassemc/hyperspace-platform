# New look, menu, top bar and Today Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Staff open the app on Today and see the approved second design, without waiting for the backend work.

**Architecture:** One server `StaffShell` (menu, top bar) replaces six copied section layouts. The look changes through the existing CSS variables, so untouched pages follow. Today is a server page whose sections load and fail alone; its date, grouping and layout rules are pure functions with tests.

**Tech Stack:** Next.js 15 App Router, React 19, Tailwind 4, Vitest 3 (node, pure logic only).

**Spec:** `docs/superpowers/specs/2026-12-25-staff-app-redesign-design.md`, stage 2a.

## Global Constraints

- Colours, type sizes, menu entries, labels and copy exactly as in the spec's stage 2.
- Everyone gets the staff version: no Money, no overdue invoices, no totals. Analytics keeps its URL and a menu entry.
- Existing dialogs and forms are reused. No new API endpoints.
- Yellow only for: waiting on staff, the current time, the button that answers a request. Status is never colour alone.
- Counts come from the API's total.

## Review Focus

1. No opening hours today, or a booking outside them: the board still shows every booking.
2. The rooms request fails while pending requests load: requests can still be answered.
3. An automatic refresh while a dialog is open must not close it or lose input.
4. A pending request whose start has passed stays and is marked.
5. A slow search answer arriving after a newer one must not replace it.

---

### Task 1: Look
`app/globals.css`, `app/layout.tsx` (Hanken Grotesk), `components/page-title.tsx`, every list page heading, booking status colours. Check: build, then list pages in a browser.

### Task 2: Menu and shell
`lib/navigation-config.ts` (+ test: every spec entry, labels, `activeUrl(pathname)` picks the longest match and never a prefix of another word), `components/shell/*`, six layouts, old sidebar removed. Resources gets a type filter in place of the per-type links.

### Task 3: Top bar
Search (`components/shell/search.ts` + test: under two characters asks nothing, one failed group does not hide the others), "Check someone in", "New booking" opening the existing forms, loaded on click.

### Task 4: Today's rules
`app/today/board.ts` and `app/today/waiting.ts` with tests: range from opening hours, widened by bookings, closed days, cancelled and no-show left out, finished and waiting marks, next five, request order and passed mark, charges grouped per customer oldest first, five per group with the full count, ending memberships soonest first and "Leaving".

### Task 5: Today page
`app/today/*`; `/`, `/dashboard`, `/dashboard/overview` redirect there. Actions used on Today also revalidate `/today`. Refresh on focus and every 60 seconds while visible, not while a dialog is open.

### Task 6: Outstanding on Invoices
Overview goes away, so the corrected `outstandingOf` moves to the Invoices page, which still used the old formula.

Each task: failing test first where there is logic, then `npm test`, `npx tsc --noEmit`, `npm run lint`. At the end: `next build`, a browser check at 1440 and 390 px as staff and admin, and one independent review.
