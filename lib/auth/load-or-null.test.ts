import { describe, expect, it, vi } from "vitest"
import { ForbiddenError, SessionExpiredError } from "@/lib/auth/api-auth"
import { loadOrNull } from "@/lib/auth/load-or-null"

vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`redirect ${url}`)
  },
}))

describe("loadOrNull", () => {
  it("passes a result through", async () => {
    expect(await loadOrNull("x", Promise.resolve(3))).toBe(3)
  })

  it("is null when the endpoint fails or refuses", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {})
    expect(await loadOrNull("x", Promise.reject(new Error("500")))).toBeNull()
    expect(await loadOrNull("x", Promise.reject(new ForbiddenError()))).toBeNull()
  })

  it("still sends an expired session to login", async () => {
    await expect(
      loadOrNull("x", Promise.reject(new SessionExpiredError())),
    ).rejects.toThrow("redirect /auth/login")
  })
})
