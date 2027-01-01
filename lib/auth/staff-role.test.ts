import { describe, expect, it } from "vitest"
import { isStaff, staffRole } from "./staff-role"

describe("staffRole", () => {
  it("treats a super admin as an admin", () => {
    expect(staffRole({ roleType: "ADMIN" })).toBe("admin")
    expect(staffRole({ roleType: "SUPER_ADMIN" })).toBe("admin")
  })

  it("treats everyone else as staff", () => {
    expect(staffRole({ roleType: "STAFF" })).toBe("staff")
  })

  it("knows a customer's account from a staff one", () => {
    expect(isStaff({ roleType: "MEMBER" })).toBe(false)
    expect((["STAFF", "ADMIN", "SUPER_ADMIN"] as const).every((roleType) => isStaff({ roleType }))).toBe(true)
  })

  it("does not guess when the role could not be read", () => {
    expect(staffRole(null)).toBeNull()
  })
})
