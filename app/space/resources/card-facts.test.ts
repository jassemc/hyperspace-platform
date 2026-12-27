import { describe, expect, it } from "vitest"
import type { ResourceRateDto } from "@/lib/service/HsService"
import { deskHolderFact, holderFact, planTiles, plansFact, priceFact, todayFact } from "./card-facts"

const TODAY = "2026-12-28"
const at = (time: string) => Date.parse(`${TODAY}T${time}:00Z`)
const block = (from: string, to: string) => ({ startMs: at(from), endMs: at(to) })
const day = (...blocks: ReturnType<typeof block>[]) => ({
  startMs: at("08:00"),
  endMs: at("18:00"),
  closed: false,
  timeZone: "UTC",
  blocks,
})

describe("todayFact", () => {
  it("says whether it is free now, and how much is booked", () => {
    expect(todayFact(day(block("14:00", "15:00")), at("10:00"))).toEqual({ value: "Free until 14:00", note: "1 booking today" })
    expect(todayFact(day(), at("10:00"))).toEqual({ value: "Free for the rest of the day", note: "No bookings today" })
  })

  it("says why nothing is on outside the hours of the day", () => {
    expect(todayFact(day(block("09:00", "10:00")), at("07:00"))).toEqual({ value: "Not open yet", note: "1 booking today" })
    expect(todayFact(day(), at("19:00")).value).toBe("Closed for the night")
  })

  it("says it is closed today without counting nothing", () => {
    expect(todayFact({ ...day(), closed: true }, at("10:00"))).toEqual({ value: "Closed today", note: null })
  })
})

describe("holderFact", () => {
  const held = (startsAt: string, endsAt: string | null, customer: string | null) => ({ startsAt, endsAt, customer })

  it("names who has it, and until when", () => {
    expect(holderFact([held("2026-12-01", null, "Acme")], TODAY)).toEqual({ value: "Acme", note: "No end date" })
    // The end is the first day without the room.
    expect(holderFact([held("2026-12-01", "2027-02-01", "Acme")], TODAY)).toEqual({
      value: "Acme",
      note: expect.stringMatching(/^Until 31 Jan/),
    })
  })

  it("names who gets it next", () => {
    expect(holderFact([held("2027-01-03", null, "Bolt")], TODAY)).toEqual({
      value: "Nobody now",
      note: expect.stringMatching(/^Bolt from 3 Jan/),
    })
  })

  it("leaves out who had it before", () => {
    expect(holderFact([held("2026-01-01", "2026-12-01", "Old")], TODAY)).toBeNull()
  })

  it("counts the others when several have it", () => {
    expect(holderFact([held("2026-12-01", null, "Acme"), held("2026-12-02", null, "Bolt")], TODAY)?.value).toBe("Acme and 1 more")
  })

  it("still says it is taken when the customer could not be loaded", () => {
    expect(holderFact([held("2026-12-01", null, null)], TODAY)?.value).toBe("A membership")
  })
})

describe("deskHolderFact", () => {
  const acme = { startsAt: "2026-12-01", endsAt: "2027-02-01", customer: "Acme" }
  const bolt = { startsAt: "2026-12-01", endsAt: null, customer: "Bolt" }

  it("names who has the office a desk is in", () => {
    expect(deskHolderFact({ own: [], around: [acme] }, TODAY)).toEqual({
      value: "Acme",
      note: "Has the whole office. Until 31 January 2027",
    })
  })

  it("prefers who has the desk itself", () => {
    expect(deskHolderFact({ own: [bolt], around: [acme] }, TODAY)?.value).toBe("Bolt")
  })

  it("has nothing to say when nobody has either", () => {
    expect(deskHolderFact({ own: [], around: [] }, TODAY)).toBeNull()
  })
})

describe("plansFact", () => {
  const plan = (name: string, priceHt: number, cycleMonths: number | null = 1) => ({ id: name, name, priceHt, cycleMonths })

  it("gives the price of the one plan a desk comes with", () => {
    expect(plansFact([plan("Full time +", 240)])).toEqual({ names: "Full time +", price: { value: "240 TND HT", note: "a month" } })
  })

  it("gives the lowest price of several, and every name", () => {
    expect(plansFact([plan("Full time", 160), plan("Day pass", 20, null)])).toEqual({
      names: "Full time, Day pass",
      price: { value: "From 20 TND HT", note: "Day pass" },
    })
  })

  it("is null when no plan is left to sell", () => {
    expect(plansFact([])).toBeNull()
  })
})

describe("priceFact", () => {
  const rate = (id: string, intervalType: string, priceHt: number) => ({ id, intervalType, priceHt, isWeekendRate: false }) as ResourceRateDto

  it("shows the price of the shortest time and counts the others", () => {
    expect(priceFact([rate("a", "day", 120), rate("b", "hour", 20), rate("c", "half_day", 70)])).toEqual({
      value: "20 TND HT",
      note: "per hour, 2 more prices",
    })
    expect(priceFact([rate("a", "day", 120), rate("b", "hour", 20)])?.note).toBe("per hour, 1 more price")
    expect(priceFact([rate("b", "hour", 20)])?.note).toBe("per hour")
    // A weekend price of the same length is one more too.
    expect(priceFact([rate("b", "hour", 20), { ...rate("c", "hour", 25), isWeekendRate: true }])?.note).toBe("per hour, 1 more price")
  })

  it("is null when none is set", () => {
    expect(priceFact([])).toBeNull()
  })
})

describe("planTiles", () => {
  it("has one for each plan, the cheapest first, with how often it is paid", () => {
    expect(
      planTiles([
        { id: "a", name: "Full time", priceHt: 160, cycleMonths: 1 },
        { id: "b", name: "Quarter", priceHt: 400, cycleMonths: 3 },
        { id: "c", name: "Day pass", priceHt: 14, cycleMonths: null },
      ]),
    ).toEqual([
      { id: "c", label: "Day pass", price: "14 TND HT", note: "One-off" },
      { id: "a", label: "Full time", price: "160 TND HT", note: "a month" },
      { id: "b", label: "Quarter", price: "400 TND HT", note: "every 3 months" },
    ])
  })
})
