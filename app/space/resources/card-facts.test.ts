import { describe, expect, it } from "vitest"
import type { ResourceRateDto, ResourceRelativeDto } from "@/lib/service/HsService"
import { customerOf, deskHolderFact, roomDay, roomHolder, holderFact, nobodyFact, planTiles, plansFact, priceFact, roomsInside, todayFact } from "./card-facts"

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

describe("todayFact of a room out of use", () => {
  const blocked = (from: string, to: string) => ({ ...day(block("15:00", "16:00")), closures: [block(from, to)] })
  it("says so, and until when", () => {
    expect(todayFact(blocked("09:00", "12:00"), at("10:00")).value).toBe("Blocked until 12:00")
    expect(todayFact(blocked("09:00", "18:00"), at("10:00")).value).toBe("Blocked for the rest of the day")
  })
  it("is free only until it starts", () => {
    expect(todayFact(blocked("12:00", "13:00"), at("10:00")).value).toBe("Free until 12:00")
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
  const plan = (name: string, priceHt: number, cycleMonths: number | null = 1) => ({ id: name, name, priceHt, vatRate: 19, cycleMonths, periodType: "month" as const, periodValue: cycleMonths ?? 0 })

  it("gives the price of the one plan a desk comes with", () => {
    expect(plansFact([plan("Full time +", 240)])).toEqual({ names: "Full time +", price: { value: "285.6 TND TTC", note: "a month" } })
  })

  it("gives the lowest price of several, and every name", () => {
    expect(plansFact([plan("Full time", 160), plan("Day pass", 20, null)])).toEqual({
      names: "Full time, Day pass",
      price: { value: "From 23.8 TND TTC", note: "Day pass" },
    })
  })

  it("is null when no plan is left to sell", () => {
    expect(plansFact([])).toBeNull()
  })
})

describe("priceFact", () => {
  const rate = (id: string, intervalType: string, priceHt: number) => ({ id, intervalType, priceHt, vatRate: 19, isWeekendRate: false }) as ResourceRateDto

  it("shows the price of the shortest time and counts the others", () => {
    expect(priceFact([rate("a", "day", 120), rate("b", "hour", 20), rate("c", "half_day", 70)])).toEqual({
      value: "23.8 TND TTC",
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
        { id: "a", name: "Full time", priceHt: 160, vatRate: 19, cycleMonths: 1, periodType: "month", periodValue: 1 },
        { id: "b", name: "Quarter", priceHt: 400, vatRate: 19, cycleMonths: 3, periodType: "month", periodValue: 3 },
        { id: "c", name: "Day pass", priceHt: 14, vatRate: 19, cycleMonths: null, periodType: "day", periodValue: 1 },
        { id: "d", name: "Open pack", priceHt: 500, vatRate: 19, cycleMonths: null, periodType: null, periodValue: 0 },
      ]),
    ).toEqual([
      { id: "c", label: "Day pass", price: "16.66 TND TTC", ht: "14 TND HT", note: "for a day" },
      { id: "a", label: "Full time", price: "190.4 TND TTC", ht: "160 TND HT", note: "a month" },
      { id: "b", label: "Quarter", price: "476 TND TTC", ht: "400 TND HT", note: "every 3 months" },
      { id: "d", label: "Open pack", price: "595 TND TTC", ht: "500 TND HT", note: "One-off" },
    ])
  })
})

describe("customerOf", () => {
  const membership = { id: "m", name: "Private Office", company: null, member: null }

  it("is the company, else the person, else what the membership is called", () => {
    const member = { id: "p", fullName: "Amira" }
    expect(customerOf({ ...membership, member, company: { id: "c", name: "Acme" } })).toBe("Acme")
    expect(customerOf({ ...membership, member })).toBe("Amira")
    expect(customerOf(membership)).toBe("Private Office")
  })
})

describe("roomDay", () => {
  const today = {
    date: "2026-12-28",
    timezone: "Africa/Tunis",
    windows: [{ open: "08:30", close: "00:00" }],
    bookings: [
      { id: "b", startsAt: "2026-12-28T09:00:00Z", endsAt: "2026-12-28T10:00:00Z", status: "pending" as const, title: null, customerName: "Amira" },
    ],
    blocks: [],
  }

  it("draws the bookings that came with the room, and is open until midnight", () => {
    const day = roomDay({ id: "r", name: "Carthage", today })
    expect(day?.closed).toBe(false)
    expect(day?.blocks).toMatchObject([{ id: "b", name: "Amira", waiting: true }])
    expect(day?.open).toEqual([{ startMs: Date.parse("2026-12-28T07:30:00Z"), endMs: Date.parse("2026-12-28T23:00:00Z") }])
  })

  it("is closed without hours, and nothing for a room nobody can book", () => {
    expect(roomDay({ id: "r", name: "Carthage", today: { ...today, windows: [], bookings: [] } })?.closed).toBe(true)
    expect(roomDay({ id: "r", name: "Hot desk" })).toBeUndefined()
  })
})

describe("roomHolder", () => {
  it("tells the desk from the office around it", () => {
    const one = (resourceId: string) => ({
      id: resourceId,
      resourceId,
      state: "current" as const,
      startsAt: "2020-01-01",
      endsAt: null,
      notes: null,
      membership: { id: "m", name: "Plan", company: { id: "c", name: "Acme" }, member: null },
    })
    expect(roomHolder({ id: "desk", assignments: [one("desk")] }, TODAY)?.note).toBe("No end date")
    expect(roomHolder({ id: "desk", assignments: [one("office")] }, TODAY)?.note).toBe("Has the whole office. No end date")
    expect(roomHolder({ id: "desk" }, TODAY)).toBeNull()
  })
})

describe("roomHolder of a room marked as taken", () => {
  const hold = (startsAt: string, endsAt: string | null, resourceId = "desk") => ({ id: "h", resourceId, startsAt, endsAt, reason: "JCI partner" })

  it("says for whom, and until when", () => {
    expect(roomHolder({ id: "desk", holds: [hold("2026-12-01", "2027-01-13")] }, TODAY)).toEqual({ value: "Taken: JCI partner", note: "Until 12 January 2027" })
    expect(roomHolder({ id: "desk", holds: [hold(TODAY, null)] }, TODAY)).toEqual({ value: "Taken: JCI partner", note: "No end date" })
  })

  it("says from when it will be", () => {
    expect(roomHolder({ id: "desk", holds: [hold("2027-01-03", null)] }, TODAY)).toEqual({ value: "Nobody now", note: "Taken: JCI partner from 3 January 2027" })
  })

  it("says that the office around it is taken", () => {
    expect(roomHolder({ id: "desk", holds: [hold(TODAY, null, "office")] }, TODAY)?.note).toBe("Has the whole office. No end date")
  })
})

describe("nobodyFact", () => {
  const seat = { active: true, status: "available" as const, capacity: 1, targetPlanIds: ["p"], plans: [{ ownDesk: true }, { ownDesk: false }] }

  it("does not offer a desk everybody sits at as if it stood empty", () => {
    expect(nobodyFact(seat)).toEqual({ value: "Nobody", note: "Shared with everybody" })
    expect(nobodyFact({ ...seat, status: "occupied" })).toEqual({ value: "Nobody", note: "All shared desks are taken" })
  })

  it("offers a desk that every plan of it promises to one member", () => {
    const own = { ...seat, plans: [{ ownDesk: true }] }
    expect(nobodyFact(own).note).toBe("Free to give")
    expect(nobodyFact({ ...own, status: "occupied" }).note).toBe("Sold, but not given yet")
  })

  it("does not promise a desk whose plans are not known", () => {
    expect(nobodyFact({ ...seat, plans: [] }).note).toBe("Shared with everybody")
  })

  it("offers a free office", () => {
    expect(nobodyFact({ ...seat, capacity: 4 }).note).toBe("Free to give")
  })

  it("says why an office nobody has is occupied, and nothing of a desk inside it", () => {
    expect(nobodyFact({ ...seat, capacity: 4, status: "occupied" }).note).toBe("Sold, but not given yet")
    expect(nobodyFact({ ...seat, targetPlanIds: [], status: "occupied" }).note).toBeNull()
  })

  it("adds nothing to an archived one", () => {
    expect(nobodyFact({ ...seat, active: false, status: "unavailable" }).note).toBeNull()
  })
})

describe("roomsInside", () => {
  const inside = (name: string, typeName = "Office Desk") =>
    ({ id: name, name, resourceTypeId: typeName, typeName, capacity: 1, status: "reserved", active: true, hidden: true }) as ResourceRelativeDto

  it("drops the repeated office, and puts desk 2 before desk 10", () => {
    const [group, ...others] = roomsInside([inside("Office 1 — Desk 10"), inside("Office 1 — Desk 2")])
    expect(others).toEqual([])
    expect(group.typeName).toBe("Office Desk")
    expect(group.rooms.map(({ label }) => label)).toEqual(["Desk 2", "Desk 10"])
  })

  it("keeps whole names when the first part differs, or there is only one", () => {
    const labels = (names: string[]) => roomsInside(names.map((name) => inside(name)))[0].rooms.map(({ label }) => label)
    expect(labels(["East — Desk 1", "West — Desk 1"])).toEqual(["East — Desk 1", "West — Desk 1"])
    expect(labels(["Office 1 — Desk 1"])).toEqual(["Office 1 — Desk 1"])
  })

  it("groups them by type", () => {
    const groups = roomsInside([inside("Desk 1"), inside("Booth", "Phone Booth"), inside("Desk 2")])
    expect(groups.map(({ typeName, rooms }) => [typeName, rooms.length])).toEqual([["Phone Booth", 1], ["Office Desk", 2]])
  })
})
