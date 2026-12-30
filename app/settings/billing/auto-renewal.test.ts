import { describe, expect, it } from "vitest"
import { autoRenewStanding, autoRenewTicked, turnsAutoRenewOn } from "./auto-renewal"

const form = (ticked: boolean) => {
  const data = new FormData()
  if (ticked) data.set("autoRenewMemberships", "on")
  return data
}

describe("autoRenewStanding", () => {
  it("says since when it is on", () => {
    expect(autoRenewStanding({ autoRenewMemberships: true, autoRenewFrom: "2026-12-30" })).toBe("On since 30 Dec 2026")
  })

  it("says Off, whatever day is left over", () => {
    expect(autoRenewStanding({ autoRenewMemberships: false, autoRenewFrom: null })).toBe("Off")
    expect(autoRenewStanding({ autoRenewMemberships: false, autoRenewFrom: "2026-12-30" })).toBe("Off")
  })

  it("says On when the day is not known", () => {
    expect(autoRenewStanding({ autoRenewMemberships: true, autoRenewFrom: null })).toBe("On")
  })
})

describe("the tick in the form", () => {
  it("is read as on or off", () => {
    expect(autoRenewTicked(form(true))).toBe(true)
    expect(autoRenewTicked(form(false))).toBe(false)
  })

  it("asks first only when it switches the renewal on", () => {
    const off = { autoRenewMemberships: false, autoRenewFrom: null }
    const on = { autoRenewMemberships: true, autoRenewFrom: "2026-12-30" }
    expect(turnsAutoRenewOn(form(true), off)).toBe(true)
    expect(turnsAutoRenewOn(form(true), on)).toBe(false)
    expect(turnsAutoRenewOn(form(false), on)).toBe(false)
    expect(turnsAutoRenewOn(form(false), off)).toBe(false)
  })
})
