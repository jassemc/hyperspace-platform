import { describe, expect, it } from "vitest"
import type { ResourceRateDto, ResourceTypeDto } from "@/lib/service/HsService"
import { lostText, partOfNote, pickRate, priceRows, sectionsOf, typeChangeNote, typeHint, whatIsSent, splitPlans } from "./room-form-sections"

const type = (id: string, canBook: boolean, canAssign = false) =>
  ({ id, slug: id, name: id, canBook, canAssign, bookingMode: canBook ? "hourly" : "none" }) as ResourceTypeDto
const meeting = type("meeting_room", true)
const booth = type("phone_booth", true)
const hot = type("hot_desk", false)
const office = type("private_office", false, true)
const officeDesk = type("office_desk", false, true)

const rate = (id: string, resourceTypeId: string, intervalType = "hour", isWeekendRate = false, priceHt = 20) =>
  ({ id, name: id, resourceTypeId, intervalType, isWeekendRate, priceHt }) as ResourceRateDto
const hours = { mon: [{ open: "09:00", close: "18:00" }] }

const room = (of: ResourceTypeDto, more = {}) => ({ resourceTypeId: of.id, rates: [], targetPlanIds: [], bookingTimes: null, ...more })

describe("sectionsOf", () => {
  const of = (chosen: ResourceTypeDto) => sectionsOf({ type: chosen, typeId: chosen.id })

  it("gives prices and hours to what is booked by time", () => {
    expect(of(meeting)).toEqual({ prices: "used", plans: "hidden", hours: "used" })
  })

  it("gives plans to desks and offices, whether or not one person holds them", () => {
    expect(of(hot)).toEqual({ prices: "hidden", plans: "used", hours: "hidden" })
    expect(of(office)).toEqual({ prices: "hidden", plans: "used", hours: "hidden" })
  })

  it("gives plans to a desk inside an office too, to pick or to leave empty", () => {
    expect(of(officeDesk)).toEqual({ prices: "hidden", plans: "used", hours: "hidden" })
  })

  it("hides them all until there is a type", () => {
    expect(sectionsOf({ type: undefined, typeId: "" })).toEqual({ prices: "hidden", plans: "hidden", hours: "hidden" })
  })

  it("keeps in sight what a room already has against its type", () => {
    expect(sectionsOf({ type: meeting, typeId: meeting.id, room: room(meeting, { targetPlanIds: ["p"] }) }).plans).toBe("leftover")
    const desk = room(hot, { rates: [rate("a", hot.id)], bookingTimes: hours })
    expect(sectionsOf({ type: hot, typeId: hot.id, room: desk })).toEqual({ prices: "leftover", plans: "used", hours: "leftover" })
  })

  it("hides it once the type is changed", () => {
    expect(sectionsOf({ type: booth, typeId: booth.id, room: room(meeting, { targetPlanIds: ["p"] }) }).plans).toBe("hidden")
  })
})

describe("typeHint", () => {
  it("says the same of every type that is not booked by time, whatever its name", () => {
    expect(typeHint(officeDesk)).toBe(typeHint(office))
    expect(typeHint(officeDesk)).not.toBe(typeHint(meeting))
  })
})

describe("partOfNote", () => {
  it("says a room inside one that is given to a membership is taken with it", () => {
    expect(partOfNote({ name: "Office 1", type: office })).toBe(
      "It is part of Office 1 and is taken with it. Leave this empty unless it is sold on its own.",
    )
  })

  it("says nothing inside an open space, where each desk has its own plans", () => {
    expect(partOfNote({ name: "Open space", type: hot })).toBeNull()
  })

  it("says nothing for a room that stands on its own, or while the type of the room around it is not known", () => {
    expect(partOfNote(undefined)).toBeNull()
    expect(partOfNote({ name: "Office 1", type: undefined })).toBeNull()
  })
})

describe("whatIsSent", () => {
  const answers = { rates: [rate("h", meeting.id)], planIds: ["p", "old"], activePlanIds: ["p"], ownHours: true }

  it("sends the prices of the type and says what is not kept", () => {
    expect(whatIsSent({ ...answers, type: meeting, typeId: meeting.id })).toEqual({
      rateIds: ["h"], planIds: [], clearHours: false, lost: { prices: 0, plans: 2, hours: false },
    })
  })

  it("never sends the prices of another type, which the API refuses", () => {
    const sent = whatIsSent({ ...answers, planIds: [], type: booth, typeId: booth.id })
    expect(sent.rateIds).toEqual([])
    expect(sent.lost).toEqual({ prices: 1, plans: 0, hours: false })
  })

  it("leaves out archived plans, which the API refuses, and keeps the old ones when the list is not there", () => {
    expect(whatIsSent({ ...answers, type: hot, typeId: hot.id }).planIds).toEqual(["p"])
    expect(whatIsSent({ ...answers, activePlanIds: null, type: hot, typeId: hot.id }).planIds).toEqual(["p", "old"])
  })

  it("clears its own hours when a room becomes a desk", () => {
    const sent = whatIsSent({ ...answers, room: room(meeting, { bookingTimes: hours }), type: hot, typeId: hot.id })
    expect(sent.clearHours).toBe(true)
    expect(sent.lost).toEqual({ prices: 1, plans: 0, hours: true })
  })

  it("sends what a room has against its type, as long as it is ticked", () => {
    const sent = whatIsSent({ ...answers, room: room(meeting, { targetPlanIds: ["p"] }), type: meeting, typeId: meeting.id })
    expect(sent.planIds).toEqual(["p"])
    expect(sent.lost.plans).toBe(0)
  })

  it("keeps everything of a room whose type could not be loaded", () => {
    const sent = whatIsSent({ ...answers, room: room(meeting), type: undefined, typeId: meeting.id })
    expect(sent).toEqual({ rateIds: ["h"], planIds: ["p"], clearHours: false, lost: { prices: 0, plans: 0, hours: false } })
  })
})

describe("typeChangeNote", () => {
  it("warns when a room that is booked by time no longer is", () => {
    expect(typeChangeNote(type("room", true), type("desk", false, true))).toMatch(/^Bookings it already has stay/)
  })

  it("has nothing to say otherwise", () => {
    expect(typeChangeNote(type("room", true), type("booth", true))).toBeNull()
    expect(typeChangeNote(type("desk", false, true), type("room", true))).toBeNull()
    expect(typeChangeNote(type("room", true), undefined)).toBeNull()
  })
})

describe("lostText", () => {
  it("says what is not kept", () => {
    expect(lostText({ prices: 2, plans: 1, hours: true }, "Hot Desk")).toBe(
      "Not kept when you save: 2 prices, 1 plan and its own hours. They do not go with Hot Desk.",
    )
    expect(lostText({ prices: 1, plans: 0, hours: false }, "Hot Desk")).toBe("Not kept when you save: 1 price. It does not go with Hot Desk.")
    expect(lostText({ prices: 0, plans: 0, hours: false }, "Hot Desk")).toBeNull()
  })
})

describe("priceRows", () => {
  it("goes from short to long, with weekend prices beside the normal ones", () => {
    const rows = priceRows([rate("day", "m", "day"), rate("weekend", "m", "hour", true), rate("hour", "m"), rate("cheap", "m", "hour", false, 18)])
    expect(rows.map(({ label, normal, weekend }) => [label, normal.map(({ id }) => id), weekend.map(({ id }) => id)])).toEqual([
      ["Per hour", ["cheap", "hour"], ["weekend"]],
      ["Per day", ["day"], []],
    ])
  })
})

describe("pickRate", () => {
  const hour = rate("hour", "m")
  const other = rate("other", "m")
  const weekend = rate("weekend", "m", "hour", true)

  it("has one price for each length, as the API wants", () => {
    expect(pickRate([hour, weekend], other)).toEqual([weekend, other])
  })

  it("takes a picked price off again", () => {
    expect(pickRate([hour, weekend], hour)).toEqual([weekend])
  })

  it("leaves the prices of another type alone", () => {
    const booths = rate("booths", "b")
    expect(pickRate([booths], hour)).toEqual([booths, hour])
  })
})

describe("splitPlans", () => {
  const plans = [{ id: "day" }, { id: "full" }, { id: "office" }]

  it("puts first the plans that rooms of this type have, and keeps the others apart", () => {
    expect(splitPlans(plans, [{ targetPlanIds: ["full", "day"] }, { targetPlanIds: ["day"] }])).toEqual({
      usual: [{ id: "day" }, { id: "full" }],
      other: [{ id: "office" }],
    })
  })

  it("offers every plan when no room of this type has one yet, or that is not known", () => {
    expect(splitPlans(plans, [{ targetPlanIds: [] }])).toEqual({ usual: plans, other: [] })
    expect(splitPlans(plans, null)).toEqual({ usual: plans, other: [] })
  })

  it("offers every plan when those the rooms have are no longer sold", () => {
    expect(splitPlans(plans, [{ targetPlanIds: ["gone"] }])).toEqual({ usual: plans, other: [] })
  })
})
