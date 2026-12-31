import { describe, expect, it } from "vitest"
import { memberGap } from "./member-gap"

const about = { fullName: "Leila", phone: "", email: "" }

describe("memberGap", () => {
  it("asks a new person for a name, and for a phone number or an email", () => {
    expect(memberGap({ ...about, fullName: " " }, true)).toBe("Enter the name of the new person.")
    expect(memberGap(about, true)).toBe("Enter a phone number or an email for Leila.")
  })
  it("is content with either one", () => {
    expect(memberGap({ ...about, phone: "22 123 456" }, true)).toBeNull()
    expect(memberGap({ ...about, email: "leila@example.test" }, true)).toBeNull()
  })
  it("asks nothing of someone already on record", () => {
    expect(memberGap(about, false)).toBeNull()
  })
})
