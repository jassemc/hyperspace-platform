import { describe, expect, it } from "vitest"
import { FormError } from "@/lib/action-state"
import { SessionExpiredError } from "@/lib/auth/api-auth"
import { mayBeSaved } from "./payment-problem"

describe("mayBeSaved", () => {
  it("is unsure when the connection dropped or the API broke down", () => {
    expect(mayBeSaved(new TypeError("fetch failed"))).toBe(true)
    expect(mayBeSaved({ status: 502 })).toBe(true)
  })

  it("is sure when the API refused the payment", () => {
    expect(mayBeSaved({ status: 409 })).toBe(false)
    expect(mayBeSaved(new SessionExpiredError())).toBe(false)
    expect(mayBeSaved(new FormError("Nothing was sent."))).toBe(false)
  })
})
