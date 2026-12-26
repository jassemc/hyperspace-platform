import { describe, expect, it } from "vitest"
import { assertApiAuthOk } from "@/lib/auth/api-auth"
import { problem, textOrNull } from "./action-state"

describe("problem", () => {
  it("keeps the API's reason when it refuses with 403", async () => {
    const response = new Response(JSON.stringify({ type: "outside_opening_hours", detail: "Closed" }), { status: 403 })
    const error = await assertApiAuthOk(response).catch((thrown) => thrown)
    expect(problem(error, "fallback")).toMatchObject({ error: "Closed", problemType: "outside_opening_hours", status: 403 })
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
