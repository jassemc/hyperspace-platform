import { describe, expect, it } from "vitest"
import type { PlanDto } from "@/lib/service/HsService"
import { fullForPlan, fullNow, openSpaceUse } from "./seats"

const seats = { capacity: 9, present: 0, held: 0, dailyPlanIds: ["orbit", "station"], soldOutPlanIds: [] as string[] }
const plan = (id: string, types: string[]) => ({ id, benefits: types.map((benefitType) => ({ benefitType })) }) as unknown as PlanDto
const orbit = plan("orbit", ["access_business_hours"])
const comet = plan("comet", ["half_day"])

describe("seats of the open space", () => {
  it("is full from the last seat on, and never without seats", () => {
    expect(fullNow({ ...seats, present: 8, held: 9 })).toBeNull()
    expect(fullNow({ ...seats, present: 9 })).toBe("The open space is full: 9 people for 9 seats.")
    expect(fullNow({ ...seats, capacity: 0, present: 3 })).toBeNull()
  })

  it("knows from the API which plans take a desk every day", () => {
    expect(openSpaceUse(orbit, seats)).toBe("daily")
    expect(openSpaceUse(plan("station", ["access_24_7", "dedicated_desk"]), seats)).toBe("daily")
    expect(openSpaceUse(comet, seats)).toBe("visit")
    expect(openSpaceUse(plan("office", ["access_24_7"]), seats)).toBeNull()
    expect(openSpaceUse(plan("address", ["domiciliation"]), seats)).toBeNull()
  })

  it("warns about sold seats for a daily plan, and about people for a start today", () => {
    const sold = { ...seats, capacity: 11, held: 9, soldOutPlanIds: ["orbit"] }
    const crowded = { ...seats, present: 12, held: 2 }
    expect(fullForPlan(orbit, sold, false)).toBe("Every desk this plan can have is already sold on the first day.")
    // The dedicated desks are still there.
    expect(fullForPlan(plan("station", ["access_24_7"]), sold, false)).toBeNull()
    expect(fullForPlan(comet, sold, true)).toBeNull()
    expect(fullForPlan(comet, crowded, true)).toContain("12 people for 9 seats")
    expect(fullForPlan(comet, crowded, false)).toBeNull()
  })
})
