import { beforeEach, expect, it, vi } from "vitest"
import { revalidateTag } from "next/cache"
import { cancelBooking } from "@/lib/service"
import { cancelBookingAction } from "./actions"

vi.mock("next/cache", () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn() }))
vi.mock("@/lib/service", () => ({ cancelBooking: vi.fn() }))

const form = (fields: Record<string, string>) => {
  const data = new FormData()
  for (const [name, value] of Object.entries({ id: "b-1", ...fields })) data.set(name, value)
  return data
}

beforeEach(() => vi.clearAllMocks())

it("closes the opportunity only when staff chose to", async () => {
  expect(await cancelBookingAction({}, form({ reason: "Full", closeLead: "yes" }))).toEqual({ success: true })
  await cancelBookingAction({}, form({ reason: "" }))
  expect(vi.mocked(cancelBooking).mock.calls).toEqual([
    ["b-1", { reason: "Full", closeLead: true }],
    ["b-1", { reason: undefined }],
  ])
  // An older API refuses a field it does not know, so it is left out when not wanted.
  expect(vi.mocked(cancelBooking).mock.calls[1][1]).not.toHaveProperty("closeLead")
  expect(revalidateTag).toHaveBeenCalledWith("stats:opportunities")
})

it("does not close it without a reason", async () => {
  expect(await cancelBookingAction({}, form({ reason: " ", closeLead: "yes" }))).toMatchObject({ success: false })
  expect(cancelBooking).not.toHaveBeenCalled()
})
