import { beforeEach, describe, expect, it, vi } from "vitest"
import { HttpError } from "@hscowork/service-generator/runtime"
import { createMember, updateMember } from "@/lib/service"
import { addPerson } from "./add-person"

vi.mock("@/lib/service", () => ({ createMember: vi.fn(), updateMember: vi.fn() }))

const AMIRA = { fullName: "Amira Ben Ali", phone: "20 123 456" }

describe("adding a person on a second try", () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(createMember).mockResolvedValue({ id: "m-9" } as never)
  })
  const first = async () => {
    const added = await addPerson(AMIRA)
    vi.mocked(createMember).mockClear()
    return added
  }

  it("does nothing for the same details", async () => {
    const added = await first()
    expect(await addPerson({ ...AMIRA }, added)).toBe(added)
    expect(createMember).not.toHaveBeenCalled()
    expect(updateMember).not.toHaveBeenCalled()
  })

  it.each([
    ["the phone", { ...AMIRA, phone: "20 123 457" }, { phone: "20 123 457", email: null }],
    ["the name", { ...AMIRA, fullName: "Amira Ben Aly" }, { fullName: "Amira Ben Aly" }],
    ["a phone taken out for an email", { fullName: AMIRA.fullName, email: "amira@example.test" }, { phone: null, email: "amira@example.test" }],
  ])("corrects the same person: %s", async (_, person, sent) => {
    const again = await addPerson(person, await first())
    expect(again.memberId).toBe("m-9")
    expect(updateMember).toHaveBeenCalledExactlyOnceWith("m-9", expect.objectContaining(sent))
    expect(createMember).not.toHaveBeenCalled()
    await addPerson(person, again)
    expect(updateMember).toHaveBeenCalledTimes(1)
  })

  it("adds somebody else when nothing typed is the same", async () => {
    const added = await first()
    vi.mocked(createMember).mockResolvedValue({ id: "m-10" } as never)
    expect((await addPerson({ fullName: "Sami", phone: "55 000 111" }, added)).memberId).toBe("m-10")
    expect(updateMember).not.toHaveBeenCalled()
  })

  it("says so when the corrected email is somebody else's", async () => {
    const added = await first()
    vi.mocked(updateMember).mockRejectedValue(new HttpError("Taken", 409, { type: "member_email_taken", detail: "Taken" }))
    await expect(addPerson({ ...AMIRA, email: "sami@example.test" }, added)).rejects.toThrow()
    expect(createMember).not.toHaveBeenCalled()
  })
})
