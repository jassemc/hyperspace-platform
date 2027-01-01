import { describe, expect, it } from "vitest"
import type { ResourceAssignmentDto, ResourceDto } from "@/lib/service/HsService"
import { holderDuring } from "./assignment-state"
import { endWithin, firstDayFor, givenWith, planNote, roomChoice, stillFree, takenNote } from "./room-choice"

const today = "2027-01-01"
const given = (startsAt: string, endsAt: string | null, membershipId = "m1", resourceId = "r1") =>
  ({
    id: `a-${startsAt}`,
    resourceId,
    startsAt,
    endsAt,
    membership: { id: membershipId, name: "Full time", company: null, member: { id: "p1", fullName: "Amira Ben Salah" } },
  }) as unknown as ResourceAssignmentDto
const room = (assignments: ResourceAssignmentDto[]) =>
  ({ id: "r1", active: true, name: "Office", resourceType: { name: "Private office" }, assignments }) as unknown as ResourceDto

describe("holderDuring", () => {
  it("is the one without an end, whatever later day is asked", () => {
    expect(holderDuring([given("2026-12-01", null)], "2027-06-01", null)?.id).toBe("a-2026-12-01")
  })

  it("is nobody from the day the room is free again", () => {
    expect(holderDuring([given("2026-12-01", "2027-01-10")], "2027-01-10", null)).toBeNull()
    expect(holderDuring([given("2026-12-01", "2027-01-10")], "2027-01-09", null)).not.toBeNull()
  })

  it("is a later one only when the days reach it", () => {
    expect(holderDuring([given("2027-02-01", null)], "2027-01-01", "2027-02-01")).toBeNull()
    expect(holderDuring([given("2027-02-01", null)], "2027-01-01", "2027-02-02")).not.toBeNull()
    expect(holderDuring([given("2027-02-01", null)], "2027-01-01", null)).not.toBeNull()
  })

  it("is nobody for a room never given", () => {
    expect(holderDuring([], "2027-01-01", null)).toBeNull()
  })
})

describe("takenNote", () => {
  it("says who has it and the last day they do", () => {
    expect(takenNote(given("2026-12-01", "2027-01-10"), "m2", today)).toBe("Taken by Amira Ben Salah until 9 January")
    expect(takenNote(given("2026-12-01", null), "m2", today)).toBe("Taken by Amira Ben Salah, no end date")
  })

  it("says from when, for one that starts later", () => {
    expect(takenNote(given("2027-02-01", null), "m2", today)).toBe("Taken by Amira Ben Salah from 1 February, no end date")
  })

  it("does not call the membership itself someone else", () => {
    expect(takenNote(given("2026-12-01", null), "m1", today)).toBe("They have it already, no end date")
  })
})

describe("roomChoice", () => {
  const days = { startsAt: "2027-01-01", endsAt: null }

  it("cannot be chosen while someone has the room", () => {
    expect(roomChoice(room([given("2026-12-01", null)]), days, "m2", today)).toMatchObject({
      id: "r1",
      title: "Office",
      detail: "Private office",
      disabled: true,
      note: "Taken by Amira Ben Salah, no end date",
    })
  })

  it("can be chosen when it is free on those days", () => {
    const choice = roomChoice(room([given("2026-12-01", "2027-01-01")]), days, "m2", today)
    expect(choice.disabled).toBeFalsy()
    expect(choice.note).toBeUndefined()
  })

  it("only mentions who has the room around it, as the API allows giving this one", () => {
    const choice = roomChoice(room([given("2026-12-01", null, "m1", "floor")]), days, "m2", today)
    expect(choice.disabled).toBeFalsy()
    expect(choice.note).toBe("The room around it: taken by Amira Ben Salah, no end date")
  })

  it("marks without stopping while the day is not chosen", () => {
    const choice = roomChoice(room([given("2026-12-01", null)]), { ...days, startsAt: "" }, "m2", today)
    expect(choice.disabled).toBeFalsy()
    expect(choice.note).toBe("Taken by Amira Ben Salah, no end date")
  })
})

describe("roomChoice of a room marked as taken", () => {
  const days = { startsAt: "2027-01-01", endsAt: null }
  const held = (startsAt: string, endsAt: string | null, resourceId = "r1") =>
    ({ ...room([]), holds: [{ id: "h", resourceId, startsAt, endsAt, reason: "JCI partner" }] }) as ResourceDto

  it("cannot be chosen in those days", () => {
    expect(roomChoice(held("2026-12-20", "2027-01-13"), days, "m2", today)).toMatchObject({
      disabled: true,
      note: "Marked as taken (JCI partner) until 12 January",
    })
    expect(roomChoice(held("2027-02-01", null), days, "m2", today).note).toBe("Marked as taken (JCI partner) from 1 February, no end date")
  })

  it("can be chosen for days it does not reach", () => {
    expect(roomChoice(held("2026-12-20", "2027-01-01"), days, "m2", today).note).toBeUndefined()
  })

  it("only mentions one of the room around it", () => {
    const choice = roomChoice(held("2026-12-20", null, "floor"), days, "m2", today)
    expect(choice.disabled).toBeFalsy()
    expect(choice.note).toBe("The room around it: marked as taken (JCI partner), no end date")
  })
})

describe("stillFree", () => {
  const office = { id: "r1", title: "Office", detail: "" }

  it("drops what was picked once other days make it taken", () => {
    expect(stillFree([office], office)).toBe(office)
    expect(stillFree([{ ...office, disabled: true }], office)).toBeNull()
    expect(stillFree([office], null)).toBeNull()
  })
})

describe("endWithin", () => {
  it("never goes past the last day of the membership", () => {
    expect(endWithin("2027-01-31", "")).toBe("2027-02-01")
    expect(endWithin("2027-01-31", "2027-03-01")).toBe("2027-02-01")
    expect(endWithin("2027-01-31", "2027-01-15")).toBe("2027-01-15")
    expect(endWithin(null, "2027-01-15")).toBe("2027-01-15")
    expect(endWithin(null, "")).toBeNull()
  })
})

describe("planNote", () => {
  const membership = { planId: "part", plan: { name: "Part time" } }

  it("says that the plan does not include the room", () => {
    expect(planNote({ targetPlanIds: ["full"] }, membership)).toBe("The plan Part time does not include this room. You can still give it.")
  })

  it("says nothing when it does, or when the room names no plan", () => {
    expect(planNote({ targetPlanIds: ["full", "part"] }, membership)).toBeNull()
    expect(planNote({ targetPlanIds: [] }, membership)).toBeNull()
  })
})

describe("firstDayFor", () => {
  it("is the first day of a membership that has not started, else the day asked for", () => {
    expect(firstDayFor({ startsAt: "2027-02-01" }, today)).toBe("2027-02-01")
    expect(firstDayFor({ startsAt: "2026-12-01" }, today)).toBe(today)
  })
})

describe("givenWith", () => {
  const plan = (kind: string, days: (number | null)[]) =>
    ({ kind, benefits: days.map((expiresAfterDays) => ({ benefitKind: "credit", expiresAfterDays })) }) as unknown as Parameters<typeof givenWith>[0]

  it("ends with the last credit of a plan bought once, as the API ends the membership", () => {
    // One day: first and last are the same, and the desk is free the day after.
    expect(givenWith(plan("one_off", [1]), today, "")).toEqual({ startsAt: today, endsAt: "2027-01-02" })
    expect(givenWith(plan("one_off", [1, 60]), today, "")).toEqual({ startsAt: today, endsAt: "2027-03-03" })
  })

  it("has no end when a plan renews, or a credit never expires", () => {
    expect(givenWith(plan("recurring", [30]), today, "").endsAt).toBeNull()
    expect(givenWith(plan("one_off", []), today, "").endsAt).toBeNull()
    expect(givenWith(undefined, today, "").endsAt).toBeNull()
  })

  it("keeps the last day staff chose", () => {
    expect(givenWith(plan("one_off", [60]), today, "2027-01-05").endsAt).toBe("2027-01-06")
  })

  it("has no end while the first day is not chosen", () => {
    expect(givenWith(plan("one_off", [60]), "", "")).toEqual({ startsAt: "", endsAt: null })
  })
})

it("does not offer an archived room", () => {
  expect(roomChoice({ ...room([]), active: false }, { startsAt: today, endsAt: null }, null, today)).toMatchObject({ disabled: true, note: "Archived" })
})
