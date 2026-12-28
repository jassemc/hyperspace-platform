import { describe, expect, it } from "vitest"
import type { PlanBenefitDto } from "@/lib/service/HsService"
import { benefitKeys, includeOptions, newCredit, readBenefits, startIncludes, toBenefits } from "./plan-includes"

const benefit = (over: Partial<PlanBenefitDto>): PlanBenefitDto => ({
  id: "b", benefitKind: "entitlement", benefitType: "access_24_7", amount: null, renewal: null, expiresAfterDays: null,
  resourceTypeId: null, amenityId: null, config: {}, createdAt: "", updatedAt: "", ...over,
})
const own = [
  benefit({ benefitKind: "credit", benefitType: "room_hour", amount: 8, renewal: "per_cycle", resourceTypeId: "meeting" }),
  benefit({ benefitKind: "credit", benefitType: "coin", amount: 3, renewal: "once", expiresAfterDays: 60 }),
  benefit({}),
  benefit({ benefitType: "parking_spot", config: { spot: 4 } }),
  benefit({ benefitKind: "amenity", benefitType: "locker", amenityId: "a1", amenityName: "Personal locker" }),
  benefit({ benefitKind: "amenity", benefitType: "community_events" }),
]
const amenities = [{ id: "a1", slug: "personal_locker", name: "Personal locker" }, { id: "a2", slug: "wifi", name: "Wi-Fi" }]
const all = (list = own) => {
  const { allowed, amenities: offered } = includeOptions(amenities, list)
  return [...allowed, ...offered]
}

describe("what a plan includes", () => {
  it("goes through the form unchanged, also what the form does not know", () => {
    expect(benefitKeys(toBenefits(startIncludes(own), all()))).toEqual(benefitKeys(own))
    expect(toBenefits(startIncludes(own), all()).find(({ benefitType }) => benefitType === "parking_spot")?.config).toEqual({ spot: 4 })
  })

  it("keeps an amenity on offer while the list is missing", () => {
    expect(includeOptions([], own).amenities.map(({ label }) => label)).toEqual(["Personal locker", "Community events"])
  })

  it("offers each amenity once", () => {
    expect(includeOptions(amenities, own).amenities.map(({ label }) => label)).toEqual(["Personal locker", "Wi-Fi", "Community events"])
  })

  it("adds a new credit and a new amenity", () => {
    const credit = { ...newCredit(0), amount: "20" }
    expect(toBenefits({ ticked: ["amenity:a2"], credits: [credit] }, all([]))).toEqual([
      { benefitKind: "credit", benefitType: "half_day", amount: 20, renewal: "per_cycle", config: {} },
      { benefitKind: "amenity", benefitType: "wifi", amenityId: "a2", config: {} },
    ])
  })

  it("ties only room hours to a kind of room, as the API demands", () => {
    const credit = { ...newCredit(0), amount: "2", resourceTypeId: "meeting" }
    expect(toBenefits({ ticked: [], credits: [credit] }, [])[0]).not.toHaveProperty("resourceTypeId")
    expect(toBenefits({ ticked: [], credits: [{ ...credit, type: "room_hour" }] }, [])[0].resourceTypeId).toBe("meeting")
  })

  it("reads what was posted, and nothing from what it cannot read", () => {
    expect(readBenefits("[]")).toEqual([])
    expect(readBenefits(undefined)).toBeUndefined()
    expect(readBenefits("{}")).toBeUndefined()
  })
})
