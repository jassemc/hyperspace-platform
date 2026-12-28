import { describe, expect, it } from "vitest"
import { signInProblem } from "./sign-in-problem"

describe("signInProblem", () => {
  it("does not say which of the two was wrong", () => {
    expect(signInProblem({ code: "invalid_credentials", status: 400 })).toBe("The email or the password is not right.")
  })

  it("asks to wait after too many tries", () => {
    expect(signInProblem({ code: "over_request_rate_limit", status: 429 })).toMatch(/Wait a few minutes/)
    expect(signInProblem({ status: 429 })).toMatch(/Wait a few minutes/)
  })

  it("tells no connection from a refusal", () => {
    expect(signInProblem({ name: "AuthRetryableFetchError", status: 0 })).toMatch(/connection/)
    expect(signInProblem(new TypeError("Failed to fetch"))).toMatch(/connection/)
  })

  it("passes on why a new password was refused", () => {
    expect(signInProblem({ code: "weak_password", message: "Password should be at least 6 characters." })).toBe("Password should be at least 6 characters.")
    expect(signInProblem({ code: "same_password", status: 422 })).toMatch(/password you have now/)
  })

  it("has an answer for everything else", () => {
    expect(signInProblem({ code: "new_code", message: "Database error" })).toBe("That did not work. Try again in a moment.")
    expect(signInProblem(null)).toBe("That did not work. Try again in a moment.")
  })
})
