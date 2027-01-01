import { describe, expect, it } from "vitest"
import { paid, planCode, sellAgainWords, soldAgainWords, stopSellingWords } from "./plan-words"

describe("planCode", () => {
  it("shows the code a plan was sold under, without what the API adds once it is no longer sold", () => {
    expect(planCode("FT_PLUS")).toBe("FT_PLUS")
    expect(planCode("FT_PLUS__archived_46b6a51c-0000-4000-8000-000000000001")).toBe("FT_PLUS")
    expect(planCode(null)).toBeNull()
  })
})

describe("stopSellingWords", () => {
  it("says what happens to those who have it", () => {
    expect(stopSellingWords(0)).toMatch(/^Nobody has it now\./)
    expect(stopSellingWords(1)).toMatch(/^The membership on it goes on as before\./)
    expect(stopSellingWords(3)).toMatch(/^The 3 memberships on it go on as before\./)
  })

  it("says how to undo it", () => {
    expect(stopSellingWords(0)).toContain("You can sell it again later, but then you choose its rooms again.")
  })
})

describe("sellAgainWords", () => {
  const plan = { priceHt: 250, vatRate: 19, hidden: false }

  it("names the price, where it shows, and what does not come back", () => {
    expect(sellAgainWords(plan)).toMatch(/^New people can get it at 297.5 TND TTC, and it is on the website again\./)
    expect(sellAgainWords(plan)).toContain("No room offers it until you choose it there again.")
  })

  it("does not promise the website for a hidden plan", () => {
    expect(sellAgainWords({ ...plan, hidden: true })).toMatch(/^New people can get it at 297.5 TND TTC\. It stays hidden from the website\./)
  })
})

describe("soldAgainWords", () => {
  const before = { name: "Full time", code: "FT__archived_46b6a51c" }

  it("says so when another plan has the code now", () => {
    expect(soldAgainWords(before, null)).toBe("Full time is on sale again, without its code FT: another plan has it now")
  })

  it("is short when nothing is missing", () => {
    expect(soldAgainWords(before, "FT")).toBe("Full time is on sale again")
    expect(soldAgainWords({ name: "Full time", code: null }, null)).toBe("Full time is on sale again")
  })
})

describe("paid", () => {
  it("says how long a plan paid once lasts", () => {
    const once = { kind: "one_off", cycleMonths: null } as const
    expect(paid({ kind: "recurring", cycleMonths: 1, periodType: "month", periodValue: 1 })).toBe("Every month")
    expect(paid({ ...once, periodType: "month", periodValue: 2 })).toBe("One time, for 2 months")
    expect(paid({ ...once, periodType: null, periodValue: 0 })).toBe("One time")
  })
})
