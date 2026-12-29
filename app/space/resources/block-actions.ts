"use server"

import { revalidatePath } from "next/cache"
import { type ActionState, problem, text } from "@/lib/action-state"
import { loadOrNull } from "@/lib/auth/load-or-null"
import { createRoomBlock, deleteRoomBlock, getListRoomBlocks, updateRoomBlock } from "@/lib/service"
import type { RoomBlockDto } from "@/lib/service/HsService"
import { wallClockToUtcMs } from "@/lib/slots"

function revalidate() {
  revalidatePath("/space/resources")
  revalidatePath("/booking/bookings")
  revalidatePath("/today")
}

/** When a room is out of use, now or later. Null when it could not be loaded. */
export async function roomBlocksAction(resourceId: string): Promise<RoomBlockDto[] | null> {
  return loadOrNull("the blocks of the room", getListRoomBlocks({ resourceId }) as Promise<RoomBlockDto[]>)
}

/** Adds a block, or changes the one whose `id` is posted. */
export async function saveRoomBlockAction(_previous: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const id = text(formData, "id")
    const resourceId = text(formData, "resourceId")
    const reason = text(formData, "reason")
    const timeZone = text(formData, "timeZone")
    const [from, to] = [text(formData, "startsAt"), text(formData, "endsAt")]
    if (!resourceId || !timeZone || !from || !to) return { error: "Choose when it starts and ends." }
    if (!reason) return { error: "Say why the room is blocked." }

    const iso = (wallClock: string) =>
      new Date(wallClockToUtcMs(wallClock.slice(0, 10), wallClock.slice(11, 16), timeZone)).toISOString()
    const block = { startsAt: iso(from), endsAt: iso(to), reason }
    if (block.endsAt <= block.startsAt) return { error: "The end must be after the start." }

    await (id ? updateRoomBlock(id, block) : createRoomBlock({ resourceId, ...block }))
    revalidate()
    return { success: true }
  } catch (error) {
    return problem(error, "The block could not be saved.")
  }
}

export async function removeRoomBlockAction(id: string): Promise<ActionState> {
  try {
    await deleteRoomBlock(id)
    revalidate()
    return { success: true }
  } catch (error) {
    return problem(error, "The block could not be removed.")
  }
}
