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

describe("textOrNull", () => {
  it("tells an emptied field from one that was not on the form", () => {
    const data = new FormData()
    data.set("email", " ")
    expect(textOrNull(data, "email")).toBeNull()
    expect(textOrNull(data, "website")).toBeUndefined()
  })
})
