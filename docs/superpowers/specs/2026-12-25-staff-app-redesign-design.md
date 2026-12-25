# Staff app redesign: design

**Date:** 2026-12-25. **Status:** approved by the owner on 2026-12-25, with the suggested answers. The second visual direction (below) was approved the same day.
**Apps:** `hyperspace-platform` (branch from `staging`) and `hscowork-backend-platform` (branch from `develop`).
**Mockups:** https://claude.ai/artifact/NcsK8Rp4pJDoHoYwG9zd9D. Where they differ from this document, this document wins (see "Corrections to the mockups").

## Why

The app is organised around database tables. The people using it have a day to run: requests to answer, people arriving, rooms in use, money to collect.

Problems confirmed on the running app and in the code:

- Overview takes expiring memberships from `/analytics/memberships`, which is admin-only. For staff the call is refused, the error is swallowed, and the page says nothing is expiring.
- Overview filters pending bookings out of the first 100 bookings by start date, and sums "Outstanding" over the latest 100 invoices. Both go wrong as data grows.
- Staff see Analytics in the menu, where every section is refused.
- Tables start about 500 px down a 900 px screen, below a title and four stat cards.
- Overview rows have no links or actions.
- Menu icons do not match their sections, and sub-pages are hidden until hover.
- The search boxes on Invoices, Check-ins, Charges and Credits send `q`, which those API lists ignore.
- `--font-geist-sans` is referenced but never loaded, so the app uses the system font.

## Who it is for

Decided by the owner: both the **front desk**, working in it all day, and the **owner**, checking in. They share one app and one Today page. Admins also get a Money section and Reports.

## Goals

1. Opening the app answers "what do I need to do now?", and most of it can be done from there.
2. Every page is reachable in one click from a menu that is always visible on desktop.
3. A list page shows its first row within 300 px of the top at 1440x900.
4. No screen presents a failed or partial load as "nothing here".
5. Today, Bookings and Check-ins work at 390 px without sideways page scroll.

## Not in this project

- Rebuilding the forms, dialogs, booking calendar, settings pages or company page. They pick up the new colours and font. The owner wants to rebuild everything **later**, as its own project; the shared pieces here must be reusable for it.
- Dark theme, translations, notifications, new roles, member-facing features.

This would be a failure if staff lose an action they have today, or if old links stop working.

## Approaches

1. **Restyle only.** Quickest, but staff still hunt for their work.
2. **Today and the menu, then lists, then the member page. Chosen by the owner.** Ships in steps and keeps the forms and calendar. Old and new styles sit side by side for a while.
3. **Rebuild everything at once.** Consistent from day one, but long and risky. Planned as later work.

## Delivery

| Stage | Contents | Needs backend first |
|---|---|---|
| 0 | Overview tells the truth | no |
| 1 | Backend additions | it is the backend |
| 2a | Look, menu, top bar, Today without Money and overdue invoices | no |
| 2b | Money, overdue invoices, Reports, admin-only parts | stage 1 |
| 3 | List pages without stat cards, bookings side panel | stage 1 |
| 4 | Member page | no |

Each stage is its own pull request and can ship alone. The backend deploys before stages 2b and 3. Order changed on 2026-12-25 so the new look can be seen before the backend work; until 2b everyone gets the staff version, and Analytics stays where it is. All backend changes are additive.

### Stage 0: Overview tells the truth

- Expiring memberships: `listMemberships` with `status=active` and `expiringBefore` = today + 30 days, in the location's time zone. Staff may call it.
- Pending bookings: `listBookings` with `status=pending`, using the response's total for the count.
- A failed list says "Could not load this list. Reload to try again." Never the empty message.
- "Outstanding" reads every page of `sent` invoices, net of payments and credit notes, until stage 1 provides the total.

### Stage 1: backend additions

- **`GET /users/me`**: `{ id, email, roleType }` for any signed-in user with a role. The app cannot tell an admin from staff today: the role lives in `users.role_id`, not in the token.
- **Check-ins list**: `open=true` returns only rows without `checkedOutAt`; `q` matches member name and email.
- **Invoices list**: `overdue=true` means status `sent`, total above zero, and due date before today in the location's time zone, longest overdue first (credit notes are negative `sent` invoices and cannot be paid); `q` matches number and customer name; each row carries `memberName` and `companyName`.
- **`GET /invoices/stats`**, admin only: `outstandingTtc`, `overdueTtc`, `overdueCount`. Outstanding is net of payments and credit notes, the rule `InvoicesService.outstandingFor` already uses on member and company pages. Overdue is net of payments and leaves credit notes out.
- **Charges list**: `q` matches description and customer name. **Charges stats** `GET /charges/stats`, admin only: `uninvoicedHt`, `uninvoicedCount`.
- **Credits list**: `q` matches member or company name.
- Regenerate the platform client afterwards.

### Stage 2: look, menu, top bar, Today, Reports

**Look (second direction).** Mockups: the "Second design" page. Colours come from the booking website, the lettering and hexagon from the logo.

| Use | Value |
|---|---|
| Text / secondary text | `#0f172a` / `#475569` |
| Board, account band, main action | `#2563eb` |
| Tints: selected row, hexagons | `#eaf2fb`, `#dbe8fd` |
| Lines | `#dbe4ef` |
| Waiting for staff, and "now" | `#fde68a` |

- Hanken Grotesk through `next/font`, for everything. Page titles pair weight 800 with 200, as the logo does: "Monday 28 December", "Bookings 3 to answer", "Ines Mabrouk". Titles 50 to 58 px, 32 on a phone.
- The current time on the rooms board is a plain yellow line with the time above it. No star or other decoration (owner, 2026-12-25).
- Hexagons only for people in the space and for credits left.
- Yellow is only for things waiting on staff, the current time, and the button that answers a request. Status is never shown by colour alone. Contrast is at least 4.5:1.
- Change the existing CSS variables, so untouched pages follow.

**Menu.** Fixed, 196 px, white, no hover panel, no icons.

- Today, Bookings, Check-ins, Leads
- People: Members, Companies, Memberships
- Money: Invoices, Charges, Credits
- Set up: Rooms and desks, Resource types, Plans, Plan categories, Rates, Extras, Discounts, Amenities, Location
- Admin only: Reports

Set up is collapsed unless you are in it. Bookings shows its pending count and Leads its `new` count. The per-type resource links go away; the Resources page gets a type filter instead. "Leads" is the label for Opportunities; the URL stays. The account menu and log out sit at the bottom. If the role cannot be read, treat the user as staff.

On a phone: a bottom bar with Today, Bookings, Members and More. More opens the full menu.

One shared shell replaces the copied section layouts.

**Top bar.** Search, "Check someone in", "New booking". The two buttons open the existing forms. Search starts at two characters, waits 250 ms, and calls the existing members, companies, bookings and invoices lists (`q`, 5 each), grouped by type. Members, companies and invoices open their page; a booking opens Bookings with it selected. One failed group says so without hiding the others.

**Today** at `/today`. `/`, `/dashboard` and `/dashboard/overview` redirect there.

1. **Rooms today.** Every bookable room, from `getBookingCalendar`, across opening hours. The board is a full-width blue band at the top. Confirmed blocks are white, finished ones pale blue, unanswered ones yellow with the word "waiting". A pending request does hold its slot (`SLOT_HOLDING_STATUSES` in `availability.service.ts`), so never present that time as free. A yellow line marks now. Bookings outside opening hours widen the range. If closed today, say so and still show any bookings. A block opens the booking details. On a phone it becomes a list of the next five bookings.
   **Booking requests are answered on the board.** Under the rooms, one pending request at a time, soonest start first, including other days, with the number left. Clicking a yellow block selects it. Confirm opens the existing dialog; Decline opens the existing cancel dialog.
2. **Also waiting for you.** One list, in this group order, at most 5 per group with "See all N":

| Group | Source and order | Action |
|---|---|---|
| New leads | opportunities, `new`, oldest first | Mark contacted: sets the stage |
| Ready to invoice | uninvoiced charges, grouped by customer, oldest first; no overall total | Create invoice: opens the existing form with that customer |
| Overdue invoices | invoices, `overdue`, longest overdue first | Record payment: opens the existing dialog |
| Memberships ending in 30 days | active, `expiringBefore`, soonest end first | Review: opens membership details, where the end date can be edited |

A pending booking whose start has passed stays, marked "Start time has passed". A cancelled membership is marked "Leaving" and has no action.

3. **In the space.** Open check-ins with name, entitlement and time in, each with Check out.
4. **Money**, admin only, directly under Rooms today: to collect, overdue, ready to invoice, and received this month. Each links to its list. The last figure is money received, from payments, against the same days last month.

Each section loads and fails on its own. Data refreshes after an action, when the window regains focus, and every 60 seconds while visible, but not while a dialog is open. No Undo: the API cannot undo a confirmation, so the existing dialogs stay the safeguard.

**Reports** at `/reports`, admin only: today's Analytics sections, plus the booking, lead, member and membership figures that have week-by-week stats. `/dashboard/analytics` redirects there. Staff who open the URL get one plain message, not five errors.

### Stage 3: lists

- Remove the stat cards from every list page. Figures with real trends live in Reports; plain counts go.
- One header row: title, main action, then status tabs with counts where the API gives them, search and filters.
- Bookings opens on Waiting when something is waiting, otherwise on upcoming confirmed bookings. Columns: customer and room, when, price, status. Requested, source and discount move to the panel.
- Selecting a booking opens a panel beside the list with the content and actions of today's details dialog. The selection is in the URL (`?booking=<id>`) so it can be linked. Below 1024 px it opens as a sheet.
- The calendar view stays as it is, without the cards above it, except its legend: "Pending (does not hold the slot)" is wrong and becomes "Pending (holds the slot until you answer)". Correct the matching code comments too.
- On a phone, Bookings and Check-ins rows stack instead of scrolling sideways.
- Other lists keep their columns and actions. Every row's main cell links to its detail page or dialog.

### Stage 4: member page

- Header: name, status, whether they are in the space, contact, employer, and the actions Book a room, Check in or Check out, Add charge, Edit. Set status moves into a menu.
- Left: plan and next date, credits left, to pay, next booking. A company-paid plan is shown as the company's, with a link.
- Right: recent activity from the data `GET /members/{id}` already returns, with links to the existing tabs for full history.
- All existing tabs and their URLs stay.

## Corrections to the mockups

- **Undo** after confirming is not possible, so it is dropped.
- **Renew** on an ending membership is wrong: renewing adds a billing cycle and the API refuses it past the end date. The action is Review.
- **History filters** on the member page become links to the existing tabs.
- **Money**, **Reports** and most Set up entries are missing from the mockups.

## Errors and access

- Hiding a menu entry is not security. The API stays the authority.
- Session, no-role and unverified-email failures keep their current redirects.
- Counts come from the API's total, never from the length of a page.

## Checks

- Unit tests: Today's grouping, order and marks; opening-hours range; menu by role; redirects. Update `navigation-config.test.ts`.
- Backend: unit and e2e tests for each new filter and endpoint, including staff refused on both stats endpoints.
- In a browser, as staff and as admin, at 1440 and 390 px: every Today action, all old URLs, keyboard use and visible focus.
- Each stage passes lint, tests and build.

## Calls made without the owner

1. Staff can open invoices, but totals and revenue are admin-only.
2. Opportunities is called Leads.
3. The app opens on Today for everyone.
4. English only, light theme only.

## Left to the builder

Component structure, file layout, query details, loading states, and the exact form of the phone lists.

## Decided by the owner on 2026-12-25

1. **One website request, one entry.** The lead stores its booking id (new nullable column, migration). Today and the Leads count leave out `new` leads whose booking is still pending. Confirming the booking marks the lead won. Declining it leaves the lead `new`, so it appears for follow-up. Leads created before this keep no link.
2. **Both the front desk and the owner invoice**, so Ready to invoice is on everyone's Today.
3. **Revenue means money received.** `GET /payments/stats`, admin only: `receivedTtc` for a date range, by payment date.
