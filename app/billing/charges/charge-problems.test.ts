import { describe, expect, it } from "vitest"
import { CHARGE_PROBLEMS } from "./charge-problems"

describe("the refusals for changing or deleting a charge", () => {
  it("says where to go instead", () => {
    expect(CHARGE_PROBLEMS.charge_not_manual).toBe("This charge was made by the app, for a booking or a membership. Change that instead.")
    expect(CHARGE_PROBLEMS.charge_already_billed).toBe("This charge is already on an invoice or receipt. Correct it with a credit note.")
    expect(CHARGE_PROBLEMS.charge_not_found).toBe("This charge no longer exists. Reload the page.")
  })

  it("asks to look again when someone billed it meanwhile", () => {
    expect(CHARGE_PROBLEMS.charge_moved).toBe("Someone just put this charge on an invoice or took it off one. Reload the page and look again.")
  })
})
