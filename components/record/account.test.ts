import { describe, expect, it } from "vitest"
import type { MembershipDto } from "@/lib/service/HsService"
import { cycleWords, dueWords, sentence, creditsLeft, planNow, splitName, termLine, whenParts } from "./account"

const TUNIS = "Africa/Tunis" // UTC+1, no summer time
const TODAY = "2026-12-28"
const balance = (over = {}) => ({
  creditType: "meeting_room", available: 7, granted: 10, consumed: 3, expired: 0, nextExpiry: null, ...over,
})
const membership = (over: Partial<MembershipDto> = {}) =>
  ({ id: "a", status: "active", startsAt: "2026-09-01", endsAt: null, cancelledAt: null, ...over }) as MembershipDto

describe("splitName", () => {
  it("sets the first word apart from the rest", () => {
    expect(splitName("Medina Digital SARL")).toEqual(["Medina", "Digital SARL"])
    expect(splitName(" Ines ")).toEqual(["Ines", ""])
  })
})

describe("creditsLeft", () => {
  it("adds up one kind of credit across memberships and keeps the soonest expiry", () => {
    const [credit] = creditsLeft([
      { membershipId: "a", balances: [balance({ nextExpiry: "2027-02-15T00:00:00Z" })] },
      { membershipId: "b", balances: [balance({ available: 1, granted: 1, consumed: 0, nextExpiry: "2027-01-15T00:00:00Z" })] },
    ])
    expect(credit).toEqual({ type: "meeting_room", left: 8, of: 11, nextExpiry: "2027-01-15T00:00:00Z" })
  })

  it("gives no total once credits have expired or run past what can be drawn", () => {
    expect(creditsLeft([{ membershipId: "a", balances: [balance({ granted: 20, consumed: 3, expired: 10 })] }])[0].of).toBeNull()
    expect(creditsLeft([{ membershipId: "a", balances: [balance({ granted: 120, consumed: 113 })] }])[0].of).toBeNull()
  })

  it("puts the kinds with credits left first and drops those never granted", () => {
    const kinds = creditsLeft([
      {
        membershipId: "a",
        balances: [
          balance({ creditType: "half_day", available: 0, granted: 4, consumed: 4 }),
          balance({ creditType: "phone_booth", available: 0, granted: 0, consumed: 0 }),
          balance(),
        ],
      },
    ])
    expect(kinds.map((kind) => kind.type)).toEqual(["meeting_room", "half_day"])
  })
})

describe("whenParts", () => {
  it("names today and tomorrow in the location's own day", () => {
    expect(whenParts("2026-12-28T10:00:00Z", TODAY, TUNIS)).toEqual({ time: "11:00", day: "today" })
    expect(whenParts("2026-12-28T23:30:00Z", TODAY, TUNIS)).toEqual({ time: "00:30", day: "tomorrow" })
    expect(whenParts("2027-01-04T08:00:00Z", TODAY, TUNIS)).toEqual({ time: "09:00", day: "Mon 4 Jan" })
  })
})

describe("planNow", () => {
  it("picks the active plan and counts the other active ones", () => {
    const items = [membership({ id: "p", status: "pending" }), membership(), membership({ id: "b" })]
    expect(planNow(items, 2)).toEqual({ membership: items[1], more: 1 })
  })

  it("falls back to a paused, then a coming one, and never to an ended one", () => {
    const paused = membership({ status: "paused" })
    const pending = membership({ status: "pending" })
    expect(planNow([pending, paused], 0)).toEqual({ membership: paused, more: 0 })
    expect(planNow([pending], 0)).toEqual({ membership: pending, more: 0 })
    expect(planNow([membership({ status: "ended" })], 0)).toBeNull()
  })
})

describe("termLine", () => {
  it.each([
    [{}, "No end date"],
    [{ endsAt: "2026-12-31" }, "Ends 31 December"],
    [{ endsAt: "2027-08-31" }, "Ends 31 August 2027"],
    [{ endsAt: "2027-08-31", cancelledAt: "2026-12-01T00:00:00Z" }, "Leaving, ends 31 August 2027"],
    [{ cancelledAt: "2026-12-01T00:00:00Z" }, "Leaving"],
    [{ status: "pending" as const, startsAt: "2027-01-04" }, "Starts 4 January 2027"],
    [{ status: "paused" as const }, "Paused"],
    [{ status: "ended" as const, endsAt: "2026-11-30" }, "Ended 30 November"],
  ])("says %o as %s", (over, words) => {
    expect(termLine(membership(over), TODAY)).toBe(words)
  })
})

describe("cycleWords", () => {
  it("says how often a plan bills", () => {
    expect([cycleWords(1), cycleWords(3), cycleWords(null)]).toEqual(["a month", "every 3 months", "once"])
  })
})

describe("dueWords", () => {
  it("calls a sent invoice overdue from the day after it was due", () => {
    expect(dueWords({ status: "sent", dueAt: "2026-12-26" }, TODAY)).toEqual({ late: true, words: "Overdue since 26 December" })
    expect(dueWords({ status: "sent", dueAt: TODAY }, TODAY).late).toBe(false)
    expect(dueWords({ status: "sent", dueAt: "2027-01-05" }, TODAY)).toEqual({ late: false, words: "Due 5 January 2027" })
  })

  it("never calls a draft overdue: the customer has not received it", () => {
    expect(dueWords({ status: "draft", dueAt: "2026-12-01" }, TODAY)).toEqual({ late: false, words: "Due 1 December" })
  })
})

describe("sentence", () => {
  it("turns an API word into the start of a sentence", () => {
    expect(sentence("meeting_room_hour")).toBe("Meeting room hour")
  })
})
