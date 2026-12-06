import { describe, expect, it } from "vitest"
import {
  assertApiAuthOk,
  EmailNotVerifiedError,
  NoRoleError,
  SessionExpiredError,
} from "./api-auth"

const problem = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/problem+json" } })

describe("assertApiAuthOk", () => {
  it("treats an unverified email as its own state, not an expired session", async () => {
    await expect(assertApiAuthOk(problem(401, { type: "email_not_verified" }))).rejects.toBeInstanceOf(
      EmailNotVerifiedError
    )
    await expect(
      assertApiAuthOk(problem(401, { type: "http_request_failed", detail: "Email not verified" }))
    ).rejects.toBeInstanceOf(EmailNotVerifiedError)
  })

  it("keeps the other 401s as they were", async () => {
    await expect(assertApiAuthOk(problem(401, { type: "user_profile_not_found" }))).rejects.toBeInstanceOf(
      NoRoleError
    )
    await expect(assertApiAuthOk(problem(401, { type: "token_invalid_or_expired" }))).rejects.toBeInstanceOf(
      SessionExpiredError
    )
    await expect(assertApiAuthOk(new Response("", { status: 401 }))).rejects.toBeInstanceOf(SessionExpiredError)
  })

  it("passes a successful response through", async () => {
    const ok = new Response("{}", { status: 200 })
    await expect(assertApiAuthOk(ok)).resolves.toBe(ok)
  })
})
