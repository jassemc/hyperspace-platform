import { HttpError } from "@hscowork/service-generator/runtime"
import { revalidatePath } from "next/cache"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { createResourceHold, deleteResourceHold, updateResourceHold } from "@/lib/service"
import { freeHoldAction, saveHoldAction } from "./hold-actions"

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }))
vi.mock("@/lib/format", async (original) => ({ ...(await original<typeof import("@/lib/format")>()), businessToday: () => "2027-01-11" }))
vi.mock("@/lib/service", () => ({ createResourceHold: vi.fn(), updateResourceHold: vi.fn(), deleteResourceHold: vi.fn() }))

const form = (fields: Record<string, string>) => {
  const data = new FormData()
  for (const [name, value] of Object.entries({ resourceId: "seat", startsAt: "2027-01-11", reason: "JCI partner", ...fields })) data.set(name, value)
  return data
}
beforeEach(() => vi.resetAllMocks())

describe("saveHoldAction", () => {
  it("sends the day after the last one as the first free day", async () => {
    expect(await saveHoldAction({}, form({ lastDay: "2027-01-31" }))).toEqual({ success: true })
    expect(createResourceHold).toHaveBeenCalledWith({ resourceId: "seat", startsAt: "2027-01-11", endsAt: "2027-02-01", reason: "JCI partner" })
  })

  it("has no end without a last day, also when one is taken away", async () => {
    await saveHoldAction({}, form({ lastDay: "" }))
    expect(createResourceHold).toHaveBeenCalledWith(expect.objectContaining({ endsAt: null }))
    await saveHoldAction({}, form({ id: "h", lastDay: "" }))
    expect(updateResourceHold).toHaveBeenCalledWith("h", { startsAt: "2027-01-11", endsAt: null, reason: "JCI partner" })
  })

  it("asks for a reason, and for days in the right order", async () => {
    expect((await saveHoldAction({}, form({ reason: " " }))).error).toBe("Say who or what it is for.")
    expect((await saveHoldAction({}, form({ lastDay: "2027-01-10" }))).error).toBe("The last day cannot be before the first.")
    expect(createResourceHold).not.toHaveBeenCalled()
  })
})

describe("freeHoldAction", () => {
  it("ends one that began earlier today, so the days before stay known", async () => {
    await freeHoldAction({ id: "h", startsAt: "2027-01-10" })
    expect(updateResourceHold).toHaveBeenCalledWith("h", { endsAt: "2027-01-11" })
    expect(deleteResourceHold).not.toHaveBeenCalled()
  })

  it.each(["2027-01-11", "2027-02-01"])("removes one that starts on %s", async (startsAt) => {
    await freeHoldAction({ id: "h", startsAt })
    expect(deleteResourceHold).toHaveBeenCalledWith("h")
    expect(updateResourceHold).not.toHaveBeenCalled()
  })
})

describe("freeHoldAction on an outdated page", () => {
  const refused = (type: string) => new HttpError("x", 409, { type, detail: "`startsAt` must be before `endsAt`" })

  it("shows the room as it is now when someone freed it first", async () => {
    vi.mocked(deleteResourceHold).mockRejectedValue(refused("resource_hold_not_found"))
    expect((await freeHoldAction({ id: "h", startsAt: "2027-01-11" })).problemType).toBe("resource_hold_not_found")
    expect(revalidatePath).toHaveBeenCalledWith("/space/resources")
  })

  it("says in plain words that its days were changed", async () => {
    vi.mocked(updateResourceHold).mockRejectedValue(refused("date_range_invalid"))
    expect((await freeHoldAction({ id: "h", startsAt: "2027-01-10" })).error).toBe("Someone just changed these days. Look at them again before you free it.")
    expect(revalidatePath).toHaveBeenCalledWith("/space/resources")
  })
})
