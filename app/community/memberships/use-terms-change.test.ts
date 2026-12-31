import { expect, it, vi } from "vitest"
import { canAskAgain } from "./use-terms-change"

vi.mock("next/navigation", () => ({ useRouter: vi.fn() }))

it("asks again after a failure, not after a refusal", () => {
  expect(canAskAgain({ success: false })).toBe(true)
  expect(canAskAgain({ success: false, status: 503 })).toBe(true)
  expect(canAskAgain({ success: false, status: 422, problemType: "discount_not_eligible" })).toBe(false)
  expect(canAskAgain({ success: true })).toBe(false)
})
