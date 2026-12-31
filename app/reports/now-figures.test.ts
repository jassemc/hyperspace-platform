import { describe, expect, it } from "vitest"
import { bookingTotals } from "@/app/booking/bookings/totals"
import { memberTotals } from "@/app/community/members/totals"
import { membershipTotals } from "@/app/community/memberships/totals"
import { opportunityTotals } from "@/app/community/opportunities/opportunity-meta"
import type { BookingStatsDto, MembershipStatsDto, MemberStatsDto, OpportunityStatsDto } from "@/lib/service/HsService"
import { bookingsNow, fullestHourNow, opportunitiesNow, peopleNow, spaceNow } from "./now-figures"
import type { FigureGroup, NowFigure } from "./report-card"

const flat = (groups: FigureGroup[]) => groups.flatMap(({ figures }) => figures)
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
const ending = [{}, {}]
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
  it("keeps people and memberships apart", () => {
    expect(peopleNow(members, memberships, movement, ending).map(({ title, figures }) => [title, figures.length])).toEqual([
      ["People", 6],
      ["Memberships", 5],
    ])
  })

  it("writes every figure of people and memberships", () => {
    expect(lines(flat(peopleNow(members, memberships, movement, ending)))).toEqual([
      ["People", "1,200", undefined],
      ["New people", "3", "this week"],
      ["Active members", "57", undefined],
      ["New members", "2", "this week"],
      ["Leads", "9", undefined],
      ["With a company", "800", undefined],
      ["Active memberships", "27", undefined],
      ["New memberships", "5", "this week"],
      ["Starting", "0", "this week"],
      ["Not started yet", "4", undefined],
      ["Ending in 30 days", "2", undefined],
    ])
  })

  it("draws each figure: a trend, the weeks, or its share", () => {
    const sparks = Object.fromEntries(flat(peopleNow(members, memberships, movement, ending)).map(({ label, spark }) => [label, spark]))
    expect(sparks["People"]).toEqual({ kind: "line", values: [1190, 1197, 1200] })
    expect(sparks["New people"]).toEqual({ kind: "bars", values: [7, 3] })
    expect(sparks["Active members"]).toEqual({ kind: "gauge", share: 57 / 1200, ends: { whole: "1,200 people" } })
    expect(sparks["Ending in 30 days"]).toEqual({ kind: "gauge", share: 2 / 27, ends: { whole: "27 active memberships" } })
  })

  it("gives no share of nobody", () => {
    const nobody = memberTotals({ total: 0, withCompany: 0, byStatus: [], byWeek: [] })
    expect(flat(peopleNow(nobody, memberships, movement, ending))[5]).toMatchObject({ value: "0", spark: { kind: "gauge", share: 0 } })
  })

  it("writes a zero when none is ending", () => {
    expect(lines(flat(peopleNow(members, memberships, movement, [])))).toContainEqual(["Ending in 30 days", "0", undefined])
  })

  const failed = (...loaded: Parameters<typeof peopleNow>) =>
    lines(flat(peopleNow(...loaded))).filter(([, , note]) => note === "could not be loaded").map(([label]) => label)

  it("puts a dash for the stats that did not load, and keeps the others", () => {
    expect(failed(members, memberships, movement, ending)).toEqual([])
    expect(failed(null, memberships, movement, ending)).toEqual([
      "People", "New people", "Active members", "New members", "Leads", "With a company",
    ])
    expect(failed(members, null, movement, ending)).toEqual([
      "New memberships", "Starting", "Not started yet",
    ])
    expect(failed(members, memberships, null, ending)).toEqual(["Active memberships"])
    expect(failed(members, memberships, movement, null)).toEqual(["Ending in 30 days"])
    expect(lines(flat(peopleNow(null, null, null, null)))).toEqual(missing(flat(peopleNow(members, memberships, movement, ending))))
  })
})

describe("opportunitiesNow", () => {
  const stages = { new: [2, 100], contacted: [0, 0], tour: [1, 50.1], quote: [3, 200.2], won: [6, 999], lost: [9, 999] } as Record<string, [number, number]>

  it("writes every figure of the opportunities", () => {
    expect(lines(opportunitiesNow(opportunityTotals(opportunityStats(stages))))).toEqual([
      ["Open opportunities", "6", undefined],
      ["Tour or quote", "4", undefined],
      ["Expected value", "350.3 TND HT", undefined],
      ["New opportunities", "4", "this week"],
      ["Won", "1", "this week"],
      ["Win rate", "40%", undefined],
    ])
  })

  it("says what is at the ends of the meters", () => {
    const ends = opportunitiesNow(opportunityTotals(opportunityStats(stages))).map(({ spark }) => spark?.kind === "gauge" && spark.ends)
    expect(ends[1]).toEqual({ whole: "6 open opportunities" })
    expect(ends[2]).toEqual({ part: "250.3 TND at a tour or quote" })
    expect(ends[5]).toEqual({ part: "6 won", whole: "9 lost" })
  })

  it("has no rate before one is won or lost", () => {
    const figures = lines(opportunitiesNow(opportunityTotals(opportunityStats({ won: [0, 0], lost: [0, 0] }))))
    expect(figures[5]).toEqual(["Win rate", "–", "none won or lost yet"])
  })

  it("puts a dash, never a zero, when the stats did not load", () => {
    expect(lines(opportunitiesNow(null))).toEqual(missing(opportunitiesNow(opportunityTotals(opportunityStats(stages)))))
  })
})

describe("fullestHourNow", () => {
  it.each([
    [{ seats: 9, peakShareThisMonth: 0.714 }, "71%", "of the hot desks"],
    [{ seats: 9, peakShareThisMonth: 0 }, "0%", "of the hot desks"],
    [{ seats: 0, peakShareThisMonth: null }, "–", "no hot desks"],
    [null, "–", "could not be loaded"],
  ])("writes %o as %s", (space, value, note) =>
    expect(fullestHourNow(space)).toMatchObject({ label: "Fullest hour this month", value, note }))
})

describe("spaceNow", () => {
  const space = { seats: 9, seatsSoldToday: 7, peakShareThisMonth: 1 }
  const labels = (groups: FigureGroup[]) => groups.map(({ title, figures }) => [title, figures.map(({ label }) => label)])

  it("keeps the open space and the bookings apart", () => {
    const groups = spaceNow(space, bookingStats([]))
    expect(labels(groups)).toEqual([
      ["Open space", ["Seats sold today", "Fullest hour this month"]],
      ["Bookings", bookingsNow(null).map(({ label }) => label)],
    ])
    expect(labels(spaceNow(null, null))).toEqual(labels(groups))
  })
})

describe("bookingsNow", () => {
  it("writes every figure of the bookings", () => {
    expect(lines(bookingsNow(bookingStats([{ name: "Alpha Room", count: 9 }, { name: "Beta", count: 2 }])))).toEqual([
      ["Bookings taken", "6", "this week"],
      ["Bookings starting", "8", "this week"],
      ["Bookings", "42", "all time"],
      ["Busiest room", "Alpha Room", undefined],
      ["Booked value", "1,240.5 TND HT", "all time, with cancelled ones"],
      ["Cancelled", "5", "all time"],
    ])
  })

  it("holds the busiest room and the cancelled ones against all bookings", () => {
    const figures = bookingsNow(bookingStats([{ name: "Alpha Room", count: 9 }]))
    expect(figures[3].spark).toEqual({ kind: "gauge", share: 9 / 42, ends: { part: "9 bookings", whole: "42 in all" } })
    expect(figures[5].spark).toEqual({ kind: "gauge", share: 5 / 42, ends: { whole: "42 bookings" } })
  })

  it("says so when no room was ever booked", () => {
    expect(lines(bookingsNow(bookingStats([])))[3]).toEqual(["Busiest room", "–", "no room booked yet"])
  })

  it("puts a dash, never a zero, when the stats did not load", () => {
    expect(lines(bookingsNow(null))).toEqual(missing(bookingsNow(bookingStats([]))))
  })
})
