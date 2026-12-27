import { describe, expect, it } from "vitest"
import { nextPath } from "./next-path"

describe("nextPath", () => {
  it("keeps a page of this app, with its filters", () => {
    expect(nextPath("/community/members?status=active")).toBe("/community/members?status=active")
  })

  it("goes to Today without one", () => {
    expect(nextPath(null)).toBe("/today")
    expect(nextPath("")).toBe("/today")
    expect(nextPath(["/a", "/b"])).toBe("/today")
  })

  it.each(["https://evil.example", "//evil.example", "/\\evil.example", "/\t/evil.example", "javascript:alert(1)", "today"])(
    "never leaves this app: %j",
    (value) => expect(nextPath(value)).toBe("/today")
  )

  it("does not come back to the login pages, unless asked to", () => {
    expect(nextPath("/auth/login")).toBe("/today")
    expect(nextPath("/x/../auth/login")).toBe("/today")
    expect(nextPath("/auth/update-password", { allowAuth: true })).toBe("/auth/update-password")
  })
})
