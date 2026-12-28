import { describe, expect, it } from "vitest"
import { creditText, benefitLabel, sortBenefits } from "./benefits"

const credit = (over: object) => ({ benefitKind: "credit", benefitType: "half_day", amount: 20, renewal: "per_cycle", ...over })

describe("benefitLabel", () => {
  it("says how many, of what, and how often", () => {
    expect(benefitLabel(credit({}))).toBe("20 half days with every payment")
    expect(benefitLabel(credit({ amount: 1, renewal: "once" }))).toBe("1 half day, given once")
  })

  it("says for how long, and where hours can be spent", () => {
    expect(benefitLabel(credit({ renewal: "once", expiresAfterDays: 60 }))).toBe("20 half days, given once, valid for 60 days")
    expect(benefitLabel(credit({ benefitType: "room_hour", amount: 8, resourceTypeName: "Meeting Room" }))).toBe("8 room hours with every payment (Meeting Room)")
    expect(benefitLabel(credit({ expiresAfterDays: 1 }))).toBe("20 half days with every payment, valid for 1 day")
  })

  it("names what is simply allowed in plain words", () => {
    expect(benefitLabel({ benefitKind: "entitlement", benefitType: "access_24_7" })).toBe("Access day and night")
    expect(benefitLabel({ benefitKind: "entitlement", benefitType: "parking_spot" })).toBe("Parking spot")
  })

  it("prefers the name of the amenity", () => {
    expect(benefitLabel({ benefitKind: "amenity", benefitType: "locker", amenityName: "Personal locker" })).toBe("Personal locker")
    expect(benefitLabel({ benefitKind: "amenity", benefitType: "community_events" })).toBe("Community events")
  })

  it("leaves out an amount a snapshot does not have", () => {
    expect(benefitLabel(credit({ amount: null }))).toBe("Half days with every payment")
  })
})

describe("sortBenefits", () => {
  it("gives one order whatever order the API sends", () => {
    const benefits = [
      { benefitKind: "amenity", benefitType: "locker" },
      { benefitKind: "entitlement", benefitType: "access_24_7" },
      credit({ amount: 10 }),
      credit({ amount: 9 }),
    ]
    const sorted = ["9 half days with every payment", "10 half days with every payment", "Access day and night", "Locker"]
    expect(sortBenefits(benefits).map(benefitLabel)).toEqual(sorted)
    expect(sortBenefits(benefits.toReversed()).map(benefitLabel)).toEqual(sorted)
  })
})

it("creditText counts credits in words", () => {
  expect(creditText("room_hour", 2)).toBe("2 room hours")
  expect(creditText("room_hour", 1)).toBe("1 room hour")
  expect(creditText("printing", 3)).toBe("3 printing")
})
