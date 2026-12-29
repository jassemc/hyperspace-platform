import { describe, expect, it } from "vitest"
import { HttpError, type Problem } from "@hscowork/service-generator/runtime"
import { assertApiAuthOk, SessionExpiredError } from "@/lib/auth/api-auth"
import { FormError, problem, textOrNull } from "./action-state"

describe("problem after a 403", () => {
  it("keeps the API's reason when it refuses with 403", async () => {
    const response = new Response(JSON.stringify({ type: "outside_opening_hours", detail: "Closed" }), { status: 403 })
    const error = await assertApiAuthOk(response).catch((thrown) => thrown)
    expect(problem(error, "fallback")).toMatchObject({ error: "Closed", problemType: "outside_opening_hours", status: 403 })
  })
})

describe("problem", () => {
  const refusal = (status: number, error: Problem) => new HttpError(error.detail ?? "", status, error)

  it("gives the reason of the API, not the message of its client", () => {
    const error = refusal(422, { type: "booking_start_in_past", detail: "Too late" })
    expect(problem(error, "fallback")).toEqual({ success: false, error: "Too late", problemType: "booking_start_in_past", status: 422 })
  })
  it.each([
    ["a refusal without a reason", refusal(409, {})],
    ["a server that broke down", refusal(502, { detail: "<html>Bad Gateway</html>" })],
    ["a lost connection", new TypeError("fetch failed")],
    ["something that is no error", null],
  ])("says what failed in our own words after %s", (_, error) => {
    expect(problem(error, "Failed to create booking").error).toBe("Failed to create booking")
  })
  it.each([new SessionExpiredError(), new FormError("Full name is required")])("keeps a message written for staff: $message", (error) => {
    expect(problem(error, "fallback").error).toBe(error.message)
  })
})

describe("problem on a wrong field", () => {
  it("says which one, not just that there is one", () => {
    const refusal = { status: 422, error: { type: "validation_error", detail: "Constraint Violation", properties: [{ vatRate: "vatRate must not be greater than 100" }, { address: ['{"zip":"zip is too long"}'] }] } }
    expect(problem(refusal, "fallback").error).toBe("vatRate must not be greater than 100. zip is too long.")
  })
})

describe("textOrNull", () => {
  it("tells an emptied field from one that was not on the form", () => {
    const data = new FormData()
    data.set("email", " ")
    expect(textOrNull(data, "email")).toBeNull()
    expect(textOrNull(data, "website")).toBeUndefined()
  })
})

describe("problem when the role is not enough", () => {
  it("says who can do it, not what the API calls it", () => {
    const refusal = { status: 403, error: { type: "insufficient_role", detail: "Insufficient role to access this resource" } }
    expect(problem(refusal, "fallback")).toMatchObject({ error: "Only an administrator can do this.", problemType: "insufficient_role" })
  })
})
