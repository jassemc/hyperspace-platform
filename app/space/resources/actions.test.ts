import { HttpError } from "@hscowork/service-generator/runtime"
import { beforeEach, describe, expect, it, vi } from "vitest"

const api = vi.hoisted(() => ({
  createResource: vi.fn(),
  updateResource: vi.fn(),
  uploadResourceImage: vi.fn(),
  deleteResourceImage: vi.fn(),
}))
vi.mock("@/lib/service", () => api)
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }))

import { createResourceAction, updateResourceAction } from "./actions"

const photo = new File(["x"], "room.jpg", { type: "image/jpeg" })
const form = (fields: Record<string, string | File>) => {
  const data = new FormData()
  const all = { id: "r1", locationId: "l1", resourceTypeId: "t1", name: "Carthage", capacity: "4", ...fields }
  for (const [name, value] of Object.entries(all)) data.set(name, value)
  return data
}

beforeEach(() => {
  vi.resetAllMocks()
  api.createResource.mockResolvedValue({ id: "new" })
})

describe("the photo of a room", () => {
  it("is saved on the new room", async () => {
    expect(await createResourceAction({}, form({ photo }))).toEqual({ success: true })
    expect(api.uploadResourceImage.mock.calls[0][0]).toBe("new")
    expect(api.uploadResourceImage.mock.calls[0][1].file.name).toBe("room.jpg")
  })

  it("does not turn an added room into a failure, which would invite adding it twice", async () => {
    api.uploadResourceImage.mockRejectedValue(new HttpError("Too large", 413, { detail: "Too large" }))
    expect(await createResourceAction({}, form({ photo }))).toEqual({ success: true, photoProblem: "Too large" })
  })

  it("keeps the edit form open when only the photo was refused", async () => {
    api.uploadResourceImage.mockRejectedValue(new HttpError("Too large", 413, { detail: "Too large" }))
    const state = await updateResourceAction({}, form({ photo }))
    expect(state.success).toBe(false)
    expect(state.error).toBe("The rest is saved, but not the photo: Too large")
  })

  it("is taken off when asked, and left alone otherwise", async () => {
    await updateResourceAction({}, form({}))
    expect(api.deleteResourceImage).not.toHaveBeenCalled()
    expect(api.uploadResourceImage).not.toHaveBeenCalled()
    await updateResourceAction({}, form({ removePhoto: "true" }))
    expect(api.deleteResourceImage).toHaveBeenCalledWith("r1")
  })
})

describe("the rooms around and inside a room", () => {
  it("are left alone when they were not changed", async () => {
    await updateResourceAction({}, form({}))
    expect(api.updateResource.mock.calls[0][1]).toMatchObject({ parentId: undefined, addChildIds: undefined, removeChildIds: undefined })
  })

  it("can be taken off", async () => {
    await updateResourceAction({}, form({ parentId: "", removeChildIds: "desk" }))
    expect(api.updateResource.mock.calls[0][1]).toMatchObject({ parentId: null, addChildIds: undefined, removeChildIds: ["desk"] })
  })

  it("are saved with a new room", async () => {
    await createResourceAction({}, form({ parentId: "floor", addChildIds: "desk" }))
    expect(api.createResource.mock.calls[0][0]).toMatchObject({ parentId: "floor", childIds: ["desk"] })
  })
})

describe("the booking rules", () => {
  it("are left alone when the form did not ask them", async () => {
    await updateResourceAction({}, form({}))
    expect(api.updateResource.mock.calls[0][1]).toMatchObject({ minDurationMin: undefined, maxDurationMin: undefined, cancellationHours: undefined, bookingGapMin: undefined })
  })

  it("are saved, and no limit takes the old one away", async () => {
    await updateResourceAction({}, form({ minDurationMin: "", maxDurationMin: "240", cancellationHours: "0", bookingGapMin: "30", minNoticeHours: "", maxAdvanceDays: "60" }))
    expect(api.updateResource.mock.calls[0][1]).toMatchObject({
      minDurationMin: null,
      maxDurationMin: 240,
      cancellationHours: 0,
      bookingGapMin: 30,
      minNoticeHours: null,
      maxAdvanceDays: 60,
    })
  })

  it("are saved with a new room", async () => {
    await createResourceAction({}, form({ minDurationMin: "60", maxDurationMin: "", cancellationHours: "24" }))
    expect(api.createResource.mock.calls[0][0]).toMatchObject({ minDurationMin: 60, maxDurationMin: null, cancellationHours: 24 })
  })
})

describe("hiding a room from the website", () => {
  it("is saved both ways, on a new room and on one that exists", async () => {
    await createResourceAction({}, form({ hidden: "on" }))
    await updateResourceAction({}, form({ hidden: "on" }))
    await createResourceAction({}, form({}))
    await updateResourceAction({}, form({}))
    expect(api.createResource.mock.calls.map(([room]) => room.hidden)).toEqual([true, false])
    expect(api.updateResource.mock.calls.map(([, room]) => room.hidden)).toEqual([true, false])
  })
})
