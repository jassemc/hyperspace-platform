import { beforeEach, expect, it, vi } from "vitest"
import { createMember } from "@/lib/service"
import { createMemberAction } from "./actions"

vi.mock("next/cache", () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn() }))
vi.mock("@/lib/service", () => ({ createMember: vi.fn() }))

const form = (fields: Record<string, string>) => {
  const data = new FormData()
  for (const [name, value] of Object.entries({ fullName: "Leila", phone: "", email: "", ...fields })) data.set(name, value)
  return data
}

beforeEach(() => vi.clearAllMocks())

it("does not add a person nobody can reach", async () => {
  expect(await createMemberAction({}, form({}))).toEqual({ success: false, error: "Enter a phone number or an email for Leila." })
  expect(createMember).not.toHaveBeenCalled()
})

it("adds one with only an email or only a phone number", async () => {
  expect(await createMemberAction({}, form({ email: "leila@example.test" }))).toEqual({ success: true })
  expect(await createMemberAction({}, form({ phone: "22 123 456" }))).toEqual({ success: true })
  expect(createMember).toHaveBeenCalledTimes(2)
})
