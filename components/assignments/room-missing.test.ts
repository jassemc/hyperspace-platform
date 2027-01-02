import { describe, expect, it } from "vitest"
import type { MembershipDto, ResourceDto } from "@/lib/service/HsService"
import { needsRooms, roomMissing } from "./room-missing"

const today = "2027-01-01"
const room = (id: string, capacity: number, targetPlanIds: string[], more = {}) =>
  ({ id, active: true, capacity, targetPlanIds, resourceType: { canAssign: true }, ...more }) as unknown as ResourceDto
const rooms = [room("seat", 1, ["station", "orbit", "comet", "pass"]), room("office", 4, ["office"]), room("office desk", 1, [])]
const membership = (planId: string, types: string[] = [], more: Partial<MembershipDto> = {}) =>
  ({ planId, status: "active", planSnapshot: { benefits: types.map((benefitType) => ({ benefitType })) }, ...more }) as unknown as MembershipDto
const station = membership("station", ["access_24_7", "dedicated_desk"])

describe("roomMissing", () => {
  it("asks for the desk a plan promises", () => {
    expect(roomMissing(station, rooms, [], today)).toBe("desk")
  })

  it("asks for the office, for a person and for a company", () => {
    expect(roomMissing(membership("office", ["access_24_7"], { memberId: "p" }), rooms, [], today)).toBe("room")
    expect(roomMissing(membership("office", ["access_24_7"], { companyId: "c" }), rooms, [], today)).toBe("room")
  })

  it.each(["orbit", "comet", "pass", "address"])("asks nothing for %s, which shares the desks or has none", (planId) => {
    expect(roomMissing(membership(planId, ["access_business_hours"]), rooms, [], today)).toBeNull()
  })

  it("is quiet once a room is given, also from a later day", () => {
    expect(roomMissing(station, rooms, [{ startsAt: "2026-12-01", endsAt: null }], today)).toBeNull()
    expect(roomMissing(station, rooms, [{ startsAt: "2027-02-01", endsAt: null }], today)).toBeNull()
  })

  it("asks again after it was given back", () => {
    expect(roomMissing(station, rooms, [{ startsAt: "2026-12-01", endsAt: today }], today)).toBe("desk")
  })

  it("asks nothing for an ended membership", () => {
    expect(roomMissing({ ...station, status: "ended" }, rooms, [], today)).toBeNull()
  })

  it("leaves out an archived office and a room booked by time", () => {
    expect(roomMissing(membership("office"), [room("office", 4, ["office"], { active: false })], [], today)).toBeNull()
    expect(roomMissing(membership("office"), [room("hall", 4, ["office"], { resourceType: { canAssign: false } })], [], today)).toBeNull()
  })
})

describe("needsRooms", () => {
  it("is true only when the rooms of the plan decide", () => {
    expect(needsRooms(membership("office"))).toBe(true)
    expect(needsRooms(station)).toBe(false)
    expect(needsRooms(membership("office", [], { status: "ended" }))).toBe(false)
  })
})
