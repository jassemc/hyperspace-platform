import { expect, it, vi } from "vitest"
import { getListMembers } from "@/lib/service"
import { searchAttachableMembers } from "./actions"

vi.mock("@/lib/service", () => ({ getListMembers: vi.fn(), updateMemberCompany: vi.fn() }))
vi.mock("@/lib/refresh-pages", () => ({ refreshPages: vi.fn() }))
vi.mock("@/lib/auth/api-auth", () => ({ escalateAuthError: vi.fn() }))

it("asks the API for people without a company", async () => {
  vi.mocked(getListMembers).mockResolvedValue({ results: [{ id: "ines" }] } as never)

  expect(await searchAttachableMembers(" ines ")).toEqual([{ id: "ines" }])
  expect(getListMembers).toHaveBeenCalledWith(expect.objectContaining({ q: "ines", withoutCompany: true }))
})
