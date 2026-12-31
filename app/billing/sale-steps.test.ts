import { describe, expect, it } from "vitest"
import { unfinishedText } from "./sale-steps"

describe("unfinishedText", () => {
  it("says what is left to do by hand", () => {
    expect(unfinishedText({ step: "payment", reason: "It is already paid." })).toBe("The payment was not recorded. It is already paid.")
    expect(unfinishedText({ step: "ticket", reason: "Do it by hand." })).toBe("The receipt was not made, so no payment is recorded. Do it by hand.")
  })
})
