import { describe, expect, it } from "vitest"
import type { DiscountDto } from "@/lib/service/HsService"
import { liveFirstByCode } from "./discount-lookup"

const discount = (id: string, code: string, status: string) =>
  ({ id, code, status }) as unknown as DiscountDto

describe("liveFirstByCode", () => {
  it("prefers the live discount when an archived one shares the code", () => {
    const found = liveFirstByCode(
      [discount("old", "LAUNCH20", "archived"), discount("new", "LAUNCH20", "active")],
      "LAUNCH20"
    )
    expect(found?.id).toBe("new")
  })

  it("falls back to the archived holder when no live one exists", () => {
    expect(liveFirstByCode([discount("old", "LAUNCH20", "archived")], "LAUNCH20")?.id).toBe("old")
  })

  it("matches the code exactly", () => {
    expect(liveFirstByCode([discount("a", "LAUNCH200", "active")], "LAUNCH20")).toBeUndefined()
  })
})
