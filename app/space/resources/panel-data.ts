"use server"

import { loadOrNull } from "@/lib/auth/load-or-null"
import { getResource } from "@/lib/service"
import type { ResourceDto } from "@/lib/service/HsService"

/** One room, with what a list leaves out: who had it last, and what is around and inside it. */
export async function openRoomAction(id: string): Promise<ResourceDto | null> {
  return loadOrNull("the room", getResource(id) as Promise<ResourceDto>)
}
