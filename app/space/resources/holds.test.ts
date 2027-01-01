import { describe, expect, it } from "vitest"
import type { ResourceDto } from "@/lib/service/HsService"
import { canBeGiven, heldDays, ownHolds } from "./holds"

const today = "2027-01-01"
const hold = (id: string, startsAt: string, endsAt: string | null, resourceId = "seat") => ({ id, resourceId, startsAt, endsAt, reason: "JCI partner" })

describe("canBeGiven", () => {
  const room = (active: boolean, canAssign: boolean) => ({ active, resourceType: { canAssign } }) as unknown as ResourceDto

  it("is an active room of a type that is given to memberships", () => {
    expect(canBeGiven(room(true, true))).toBe(true)
    expect(canBeGiven(room(false, true))).toBe(false)
    expect(canBeGiven(room(true, false))).toBe(false)
    expect(canBeGiven({ active: true })).toBe(false)
  })
})

describe("heldDays", () => {
  it("names the last day, which is the day before it is free", () => {
    expect(heldDays(hold("a", "2026-12-20", "2027-01-13"), today)).toBe("20 December 2026 to 12 January")
    expect(heldDays(hold("a", today, null), today)).toBe("From 1 January, no end date")
    expect(heldDays(hold("a", today, "2027-01-02"), today)).toBe("1 January")
  })
})

describe("ownHolds", () => {
  it("has those of the room itself that are not over, the earliest first", () => {
    const holds = [hold("later", "2027-02-01", null), hold("now", "2026-12-01", "2027-01-13"), hold("over", "2026-12-01", today), hold("office", today, null, "office")]
    expect(ownHolds({ id: "seat", holds }, today).map(({ id }) => id)).toEqual(["now", "later"])
    expect(ownHolds({ id: "seat" }, today)).toEqual([])
  })
})
