import { beforeEach, describe, expect, it, vi } from "vitest"
import { getAuthenticatedUser } from "./user"

const auth = vi.hoisted(() => ({ getClaims: vi.fn(), getUser: vi.fn() }))
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ auth }) }))
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`to ${url}`)
  },
}))

const claims = (more: object) => auth.getClaims.mockResolvedValue({ data: { claims: { sub: "u1", ...more } }, error: null })

describe("getAuthenticatedUser", () => {
  beforeEach(() => vi.clearAllMocks())

  it("reads the signed token, without asking Supabase who it is", async () => {
    claims({ email: "amira@example.test", user_metadata: { full_name: "Amira B" } })
    expect(await getAuthenticatedUser()).toEqual({ id: "u1", email: "amira@example.test", name: "Amira B" })
    expect(auth.getUser).not.toHaveBeenCalled()
  })

  it.each([
    [{ email: "amira@example.test", user_metadata: {} }, "amira"],
    [{}, "User"],
  ])("finds something to call them without a name", async (token, name) => {
    claims(token)
    expect((await getAuthenticatedUser()).name).toBe(name)
  })

  it.each([
    { data: null, error: null },
    { data: null, error: new Error("bad signature") },
  ])("sends a token that is not valid to the login page", async (answer) => {
    auth.getClaims.mockResolvedValue(answer)
    await expect(getAuthenticatedUser()).rejects.toThrow("to /auth/login?reason=expired")
  })
})
