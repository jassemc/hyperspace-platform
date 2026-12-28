import { describe, expect, it } from "vitest"
import { withRecord } from "./address"

const params = new URLSearchParams("name=sami&page=2")

describe("withRecord", () => {
  it("names the open record and keeps the rest", () => {
    expect(withRecord(params, "room", "r1")).toBe("?name=sami&page=2&room=r1")
  })

  it("leaves the record out once it is closed", () => {
    expect(withRecord(new URLSearchParams("name=sami&room=r1"), "room", null)).toBe("?name=sami")
  })

  it("names the tab the list chose itself", () => {
    expect(withRecord(params, "booking", "b1", "pending")).toBe("?name=sami&page=2&booking=b1&status=pending")
  })

  it("keeps a tab that is already named", () => {
    expect(withRecord(new URLSearchParams("status=all"), "booking", "b1", "pending")).toBe("?status=all&booking=b1")
  })
})
