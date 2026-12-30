import { describe, expect, it } from "vitest"
import type { PlanDto } from "@/lib/service/HsService"
import { fullForPlan, fullNow, openSpaceUse } from "./seats"

const plan = (types: string[], slug = "coworking") =>
  ({ benefits: types.map((benefitType) => ({ benefitType })), category: { slug } }) as unknown as PlanDto

describe("seats of the open space", () => {
  it("is full from the last seat on, and never without seats", () => {
    expect(fullNow({ capacity: 9, present: 8, held: 9 })).toBeNull()
    expect(fullNow({ capacity: 9, present: 9, held: 0 })).toBe("The open space is full: 9 people for 9 seats.")
    expect(fullNow({ capacity: 0, present: 3, held: 0 })).toBeNull()
  })

  it("knows which plans sit in the open space", () => {
    expect(openSpaceUse(plan(["half_day"]))).toBe("visit")
    expect(openSpaceUse(plan(["access_business_hours"]))).toBe("daily")
    expect(openSpaceUse(plan(["access_24_7", "dedicated_desk"]))).toBeNull()
    expect(openSpaceUse(plan(["access_business_hours"], "private_office"))).toBeNull()
    expect(openSpaceUse(plan(["domiciliation"], "domiciliation"))).toBeNull()
  })

  it("warns about sold seats for a daily plan, and about people for a start today", () => {
    const sold = { capacity: 9, present: 0, held: 9 }
    const crowded = { capacity: 9, present: 12, held: 2 }
    expect(fullForPlan(plan(["access_24_7"]), sold, false)).toContain("already sold")
    expect(fullForPlan(plan(["half_day"]), sold, true)).toBeNull()
    expect(fullForPlan(plan(["half_day"]), crowded, true)).toContain("12 people for 9 seats")
    expect(fullForPlan(plan(["half_day"]), crowded, false)).toBeNull()
  })
})
