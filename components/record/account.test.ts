import { describe, expect, it } from "vitest"
import type { MembershipDto } from "@/lib/service/HsService"
import { calledOff, creditReason, cycleWords, dueWords, lastDay, membershipPeriodWords, periodWords, shortDay, sentence, creditsLeft, planNow, splitName, termLine, whenParts } from "./account"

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

/** A membership whose plan grants these credits each cycle. */
const granting = (id: string, amounts: Record<string, number>, over: Partial<MembershipDto> = {}) =>
  membership({
    id,
    planSnapshot: {
      benefits: Object.entries(amounts).map(([benefitType, amount]) => ({ benefitKind: "credit", benefitType, amount })),
    },
    ...over,
  })

describe("creditsLeft", () => {
  it("adds up one kind of credit across memberships and keeps the soonest expiry", () => {
    const [credit] = creditsLeft(
      [
        { membershipId: "a", balances: [balance({ nextExpiry: "2027-02-15T00:00:00Z" })] },
        { membershipId: "b", balances: [balance({ available: 1, granted: 1, consumed: 0, nextExpiry: "2027-01-15T00:00:00Z" })] },
      ],
      [granting("a", { meeting_room: 10 }), granting("b", { meeting_room: 1 })],
    )
    expect(credit).toEqual({ type: "meeting_room", left: 8, of: 11, nextExpiry: "2027-01-15T00:00:00Z" })
  })

  it("counts out of what the plan gives, not of everything ever granted", () => {
    const renewed = [{ membershipId: "a", balances: [balance({ available: 5, granted: 10, consumed: 5 })] }]
    expect(creditsLeft(renewed, [granting("a", { meeting_room: 5 })])[0].of).toBe(5)
  })

  it("leaves an ended membership out of the total", () => {
    const blocks = [
      { membershipId: "a", balances: [balance()] },
      { membershipId: "old", balances: [balance({ available: 0, granted: 10, consumed: 10 })] },
    ]
    const memberships = [granting("a", { meeting_room: 10 }), granting("old", { meeting_room: 10 }, { status: "ended" })]
    expect(creditsLeft(blocks, memberships)[0]).toMatchObject({ left: 7, of: 10 })
  })

  it("gives no total when a membership is unknown, or more is left than the plan gives", () => {
    const blocks = [{ membershipId: "a", balances: [balance()] }]
    expect(creditsLeft(blocks, [])[0].of).toBeNull()
    expect(creditsLeft(blocks, [granting("a", { meeting_room: 5 })])[0].of).toBeNull()
      })

  it("keeps a large total, which is drawn as piles", () => {
    const blocks = [{ membershipId: "a", balances: [balance()] }]
    expect(creditsLeft(blocks, [granting("a", { meeting_room: 40 })])[0].of).toBe(40)
  })

  it("puts the kinds with credits left first and drops those never granted", () => {
    const kinds = creditsLeft(
      [
        {
          membershipId: "a",
          balances: [
            balance({ creditType: "half_day", available: 0, granted: 4, consumed: 4 }),
            balance({ creditType: "phone_booth", available: 0, granted: 0, consumed: 0 }),
            balance(),
          ],
        },
      ],
      [],
    )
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
    expect(planNow(items)).toEqual({ membership: items[1], more: 1 })
  })

  it("falls back to a paused, then a coming one, and never to an ended one", () => {
    const paused = membership({ status: "paused" })
    const pending = membership({ status: "pending" })
    expect(planNow([pending, paused])).toEqual({ membership: paused, more: 0 })
    expect(planNow([pending])).toEqual({ membership: pending, more: 0 })
    expect(planNow([membership({ status: "ended" })])).toBeNull()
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
    [{ status: "pending" as const, startsAt: "2027-01-04", endsAt: "2027-03-31" }, "Starts 4 January 2027, ends 31 March 2027"],
    [{ status: "paused" as const }, "Paused"],
    [{ status: "paused" as const, endsAt: "2027-03-31" }, "Paused, ends 31 March 2027"],
    [{ status: "ended" as const, endsAt: "2026-11-30" }, "Ended 30 November"],
    [{ status: "ended" as const, endsAt: "2026-11-30", cancelledAt: "2026-10-31" }, "Ended 30 November"],
    [{ status: "ended" as const, endsAt: "2026-12-20", startsAt: "2026-12-20", cancelledAt: "2026-12-20" }, "Ended 20 December"],
    [{ status: "ended" as const, startsAt: "2027-01-04", endsAt: "2027-01-27", cancelledAt: "2026-12-28" }, "Cancelled before it started"],
  ])("says %o as %s", (over, words) => {
    expect(termLine(membership(over), TODAY)).toBe(words)
  })
})

describe("calledOff", () => {
  it("is for a membership cancelled before its first day, not on it or later", () => {
    const starting = { startsAt: "2027-01-04" }
    expect(calledOff({ ...starting, cancelledAt: "2027-01-03" })).toBe(true)
    expect(calledOff({ ...starting, cancelledAt: "2027-01-04" })).toBe(false)
    expect(calledOff({ ...starting, cancelledAt: null })).toBe(false)
  })
})

describe("cycleWords", () => {
  it("says how often a plan bills", () => {
    expect([cycleWords(1), cycleWords(3), cycleWords(null)]).toEqual(["a month", "every 3 months", "once"])
  })
})

describe("periodWords", () => {
  it("says what one payment pays for", () => {
    const soldOnce = (periodType: "half_day" | "day" | "week" | "month" | null, periodValue: number) =>
      periodWords({ cycleMonths: null, periodType, periodValue })
    expect(periodWords({ cycleMonths: 3, periodType: "month", periodValue: 3 })).toBe("every 3 months")
    expect([soldOnce("half_day", 1), soldOnce("day", 1), soldOnce("week", 1), soldOnce("month", 2), soldOnce("half_day", 2), soldOnce(null, 0)]).toEqual([
      "for half a day", "for a day", "for a week", "for 2 months", "for 2 half days", "once",
    ])
  })

  it("reads a membership by its own terms", () => {
    const sold = (cycleMonths: number | null) =>
      membership({ periodType: "month", periodValue: 2, planSnapshot: { plan: { cycleMonths } } })
    expect([membershipPeriodWords(sold(2)), membershipPeriodWords(sold(null))]).toEqual(["every 2 months", "for 2 months"])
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

describe("shortDay", () => {
  it("names today, and the year once it is another one", () => {
    expect(shortDay("2026-12-28T09:00:00Z", TODAY, TUNIS)).toBe("Today")
    expect(shortDay("2026-12-22T09:00:00Z", TODAY, TUNIS)).toBe("22 Dec")
    expect(shortDay("2025-12-22T09:00:00Z", TODAY, TUNIS)).toBe("22 Dec 2025")
  })
})

describe("lastDay", () => {
  it("is the day before an exclusive end", () => {
    expect(lastDay("2027-01-01")).toBe("2026-12-31")
  })
})

describe("creditReason", () => {
  it("leaves out the id of the booking", () => {
    expect(creditReason("booking 4b88b6c0-009e-4e52-a637-16ca5f83eb2f")).toBe("booking")
    expect(creditReason("membership created — Full time +")).toBe("membership created — Full time +")
    expect(creditReason(null)).toBe("")
  })
})
