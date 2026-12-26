import { cache } from "react"
import { getMe } from "@/lib/service"
import type { MeDto } from "@/lib/service/HsService"
import { loadOrNull } from "./load-or-null"
import { staffRole } from "./staff-role"

/** Asked once per page load. Decides what is shown; the API decides what is allowed. */
export const currentRole = cache(async () =>
  staffRole(await loadOrNull("your role", getMe() as Promise<MeDto>)),
)

/** False when the role could not be read: the staff version of a page works for everyone. */
export async function isAdmin(): Promise<boolean> {
  return (await currentRole()) === "admin"
}
