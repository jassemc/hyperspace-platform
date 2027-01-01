import { describe, expect, it } from "vitest"
import type { ResourceDto } from "@/lib/service/HsService"
import { noRoomHint, roomsToSell } from "./rooms-to-sell"

const today = "2027-01-01"
const days = { startsAt: "2027-01-05", endsAt: null }
const room = (id: string, more: Partial<ResourceDto> = {}) =>
  ({
    id,
    name: id,
    active: true,
    capacity: 1,
    targetPlanIds: ["orbit", "station"],
    resourceType: { name: "Hot Desk", canAssign: true },
    assignments: [],
    ...more,
  }) as unknown as ResourceDto
const taken = room("Seat 2", {
  assignments: [
    { id: "a", resourceId: "Seat 2", startsAt: "2026-12-01", endsAt: null, membership: { id: "m1", name: "Orbit", company: null, member: { id: "p", fullName: "Amira Ben Salah" } } },
  ] as unknown as ResourceDto["assignments"],
})
const office = room("Office", { capacity: 4, targetPlanIds: ["office"] })
const sell = (planId: string, ownRoom: { id: string; name: string } | null = null, rooms: ResourceDto[] | null = [room("Seat 1"), taken, office]) =>
  roomsToSell({ rooms, ownRoom, planId, days, today })

describe("roomsToSell", () => {
  it("has the desks the plan sells, and names who has a taken one", () => {
    const [free, other, ...rest] = sell("orbit")
    expect(free).toMatchObject({ id: "Seat 1", detail: "Hot Desk" })
    expect(free.disabled).toBeFalsy()
    expect(other).toMatchObject({ id: "Seat 2", disabled: true, note: "Taken by Amira Ben Salah, no end date" })
    expect(rest).toEqual([])
  })

  it("leaves out an archived one", () => {
    expect(sell("orbit", null, [room("Seat 1", { active: false })])).toEqual([])
  })

  it("has the room kept for them, also when their plan does not sell it", () => {
    expect(sell("orbit", { id: "Office", name: "Office" }).map(({ id }) => id)).toEqual(["Seat 1", "Seat 2", "Office"])
  })

  it("keeps it on offer while the list loads, and not once the list says it cannot be given", () => {
    const hall = { id: "hall", name: "Meeting room" }
    expect(sell("orbit", hall, null)).toEqual([{ id: "hall", title: "Meeting room", detail: "" }])
    expect(sell("orbit", hall).map(({ id }) => id)).toEqual(["Seat 1", "Seat 2"])
  })
})

describe("noRoomHint", () => {
  const plan = (id: string, name: string, types: string[] = []) => ({ id, name, benefits: types.map((benefitType) => ({ benefitType })) })
  const rooms = [room("Seat 1"), office]

  it("says that the plan comes with a desk or a room, or that sharing is fine", () => {
    expect(noRoomHint(plan("station", "Station", ["dedicated_desk"]), rooms)).toBe(
      "Station comes with a desk of their own. Choose it now, or later from the membership.",
    )
    expect(noRoomHint(plan("office", "Big office"), rooms)).toBe("Big office comes with a room of their own. Choose it now, or later from the membership.")
    expect(noRoomHint(plan("orbit", "Orbit"), rooms)).toBe("Only if they keep the same desk. Without one they sit at any free desk.")
  })
})
