import { beforeEach, describe, expect, it, vi } from "vitest"
import { HttpError } from "@hscowork/service-generator/runtime"
import { checkIn, createMember } from "@/lib/service"
import { checkInAction } from "./actions"

vi.mock("next/cache", () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn() }))
vi.mock("@/lib/service", () => ({ checkIn: vi.fn(), checkOut: vi.fn(), createMember: vi.fn(), getCheckoutTerms: vi.fn(), updateCheckin: vi.fn() }))
vi.mock("@/lib/locations", () => ({ primaryTimeZone: vi.fn() }))

const form = (fields: Record<string, string>) => {
  const data = new FormData()
  for (const [name, value] of Object.entries(fields)) data.set(name, value)
  return data
}
const SAMI = { newPersonName: "Sami", newPersonPhone: "20 123 456", newPersonEmail: "", force: "trial" }

describe("checkInAction", () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(createMember).mockResolvedValue({ id: "new-1" } as never)
  })

  it("adds a new person and checks them in", async () => {
    expect(await checkInAction({}, form(SAMI))).toEqual({ success: true })
    expect(createMember).toHaveBeenCalledWith({ fullName: "Sami", phone: "20 123 456", email: undefined })
    expect(checkIn).toHaveBeenCalledWith(expect.objectContaining({ memberId: "new-1", force: "trial" }))
  })

  it("does not add them again when the check-in is tried a second time", async () => {
    vi.mocked(checkIn).mockRejectedValueOnce(new HttpError("No", 400, { type: "location_required", detail: "No" }))
    const refused = await checkInAction({}, form(SAMI))
    expect(refused).toMatchObject({ success: false, problemType: "location_required", added: { memberId: "new-1" }, onRecord: true })

    expect(await checkInAction(refused, form(SAMI))).toEqual({ success: true })
    expect(createMember).toHaveBeenCalledTimes(1)
    expect(checkIn).toHaveBeenLastCalledWith(expect.objectContaining({ memberId: "new-1" }))
  })

  it("checks nobody in when the person could not be added, also after somebody else was", async () => {
    vi.mocked(createMember).mockRejectedValue(new HttpError("Taken", 409, { type: "member_email_taken", detail: "Taken" }))
    expect(await checkInAction({ added: { memberId: "other", typed: "x" } }, form(SAMI))).toMatchObject({ success: false, problemType: "member_email_taken", onRecord: false })
    expect(checkIn).not.toHaveBeenCalled()
  })

  it("goes by who is chosen now, not by somebody added before", async () => {
    await checkInAction({ added: { memberId: "new-1", typed: "x" } }, form({ memberId: "m-2", force: "plan" }))
    expect(createMember).not.toHaveBeenCalled()
    expect(checkIn).toHaveBeenCalledWith(expect.objectContaining({ memberId: "m-2", force: undefined }))
  })
})
