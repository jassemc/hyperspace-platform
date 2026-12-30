import { describe, expect, it } from "vitest"
import { bookingTotals } from "@/app/booking/bookings/totals"
import { memberTotals } from "@/app/community/members/totals"
import { membershipTotals } from "@/app/community/memberships/totals"
import { opportunityTotals } from "@/app/community/opportunities/opportunity-meta"
import type { BookingStatsDto, MembershipStatsDto, MemberStatsDto, OpportunityStatsDto } from "@/lib/service/HsService"
import { bookingsNow, opportunitiesNow, peopleNow } from "./now-figures"
import type { NowFigure } from "./report-card"

const lines = (figures: NowFigure[]) => figures.map(({ label, value, note }) => [label, value, note])
const missing = (figures: NowFigure[]) => lines(figures).map(([label]) => [label, "–", "could not be loaded"])

const members = memberTotals({
  total: 1200,
  withCompany: 800,
  byStatus: [{ status: "active", count: 57 }, { status: "lead", count: 9 }],
  byWeek: [{ week: "2026-10-05", created: 7, joined: 6 }, { week: "2026-10-12", created: 3, joined: 2 }],
} as MemberStatsDto)
const memberships = membershipTotals({
  total: 90,
  byStatus: [{ status: "active", count: 26 }, { status: "pending", count: 4 }, { status: "ended", count: 58 }],
  byBillTo: [],
  byPlan: [{ planId: "p1", name: "Full time", count: 12 }],
  byWeek: [{ week: "2026-10-05", created: 8, starting: 8 }, { week: "2026-10-12", created: 5, starting: 0 }],
} as unknown as MembershipStatsDto)
const movement = [{ month: "2026-10", started: 3, ended: 1, activeAtEnd: 27 }]

const opportunityStats = (stages: Record<string, [count: number, value: number]>) =>
  ({
    byStage: Object.entries(stages).map(([stage, [count, expectedValue]]) => ({ stage, count, expectedValue })),
    bySource: [],
    byWeek: [{ week: "2026-10-05", created: 9, won: 9, lost: 9, value: 0 }, { week: "2026-10-12", created: 4, won: 1, lost: 0, value: 0 }],
  }) as OpportunityStatsDto

const bookingStats = (rooms: { name: string; count: number }[]) =>
  bookingTotals({
    total: 42,
    bookedValueHt: 1240.5,
    byStatus: [{ status: "cancelled", count: 5, valueHt: 180 }],
    bySource: [],
    byResource: rooms,
    byWeek: [{ week: "2026-10-12", created: 6, starting: 8, bookedValueHt: 320 }],
  } as unknown as BookingStatsDto)

describe("peopleNow", () => {
  it("keeps every figure of the old people and membership cards, and says what each covers", () => {
    expect(lines(peopleNow(members, memberships, movement))).toEqual([
      ["People", "1,200", "all time"],
      ["New people", "3", "added this week"],
      ["Active members", "57", "right now"],
      ["New members", "2", "first membership started this week"],
      ["Leads", "9", "right now, an open opportunity and nothing bought yet"],
      ["With a company", "800", "right now, 67% of all people"],
      ["Active memberships", "27", "right now"],
      ["New memberships", "5", "added this week"],
      ["Pending", "4", "memberships not started yet, right now"],
      ["Starting", "0", "memberships that start this week"],
      ["Ended memberships", "58", "all time"],
      ["Memberships", "90", "all time, day passes not counted"],
    ])
  })

  it("gives no share of nobody", () => {
    const nobody = memberTotals({ total: 0, withCompany: 0, byStatus: [], byWeek: [] })
    expect(lines(peopleNow(nobody, memberships, movement))[5]).toEqual(["With a company", "0", "right now"])
  })

  it("puts a dash for the stats that did not load, and keeps the others", () => {
    const all = lines(peopleNow(members, memberships, movement))
    expect(lines(peopleNow(null, memberships, movement)).slice(6)).toEqual(all.slice(6))
    expect(lines(peopleNow(null, memberships, movement)).slice(0, 6)).toEqual(missing(peopleNow(null, null, null)).slice(0, 6))
    const [active, ...others] = lines(peopleNow(members, memberships, null)).slice(6)
    expect(active).toEqual(["Active memberships", "–", "could not be loaded"])
    expect(others).toEqual(all.slice(7))
    expect(lines(peopleNow(null, null, null))).toEqual(missing(peopleNow(members, memberships, movement)))
  })
})

describe("opportunitiesNow", () => {
  const stages = { new: [2, 100], contacted: [0, 0], tour: [1, 50.1], quote: [3, 200.2], won: [6, 999], lost: [9, 999] } as Record<string, [number, number]>

  it("keeps every figure of the old lead cards, and says what each covers", () => {
    expect(lines(opportunitiesNow(opportunityTotals(opportunityStats(stages))))).toEqual([
      ["Open opportunities", "6", "right now"],
      ["Tour or quote", "4", "right now, of the open ones"],
      ["Most sit in", "Quote", "right now, 3 opportunities"],
      ["Expected value", "350.3 TND HT", "right now, of the open ones"],
      ["New opportunities", "4", "this week"],
      ["Won", "1", "this week"],
      ["Win rate", "40%", "all time, 6 won and 9 lost"],
      ["Opportunities", "21", "all time"],
    ])
  })

  it("has no stage and no rate before there is anything to count", () => {
    const figures = lines(opportunitiesNow(opportunityTotals(opportunityStats({ won: [0, 0], lost: [0, 0] }))))
    expect(figures[2]).toEqual(["Most sit in", "–", "nothing open right now"])
    expect(figures[6]).toEqual(["Win rate", "–", "none won or lost yet"])
  })

  it("puts a dash, never a zero, when the stats did not load", () => {
    expect(lines(opportunitiesNow(null))).toEqual(missing(opportunitiesNow(opportunityTotals(opportunityStats(stages)))))
  })
})

describe("bookingsNow", () => {
  it("keeps every figure of the old booking cards, and says what each covers", () => {
    expect(lines(bookingsNow(bookingStats([{ name: "Alpha Room", count: 9 }, { name: "Beta", count: 2 }])))).toEqual([
      ["Bookings taken", "6", "this week"],
      ["Bookings starting", "8", "this week"],
      ["Bookings", "42", "all time"],
      ["Busiest room", "Alpha Room", "all time, 9 bookings"],
      ["Booked value", "1,240.5 TND HT", "all time, cancelled ones included, 0 when paid with credits"],
      ["Cancelled", "5", "all time"],
      ["Value released", "180 TND HT", "all time, from cancelled bookings"],
    ])
  })

  it("says so when no room was ever booked", () => {
    expect(lines(bookingsNow(bookingStats([])))[3]).toEqual(["Busiest room", "–", "no room booked yet"])
  })

  it("puts a dash, never a zero, when the stats did not load", () => {
    expect(lines(bookingsNow(null))).toEqual(missing(bookingsNow(bookingStats([]))))
  })
})
