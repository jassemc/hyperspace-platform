import { describe, expect, it } from "vitest"
import { TYPE_USES, typeUseOf } from "./type-use"

describe("typeUseOf", () => {
  it("reads back every use it writes", () => {
    for (const { value, flags } of TYPE_USES) expect(typeUseOf(flags)).toBe(value)
  })
  it("does not guess for a mix the form cannot make", () => {
    expect(typeUseOf({ bookingMode: "daily", canBook: false, canAssign: true })).toBe("")
  })
})
