import { cache } from "react"
import { redirect } from "next/navigation"
import { getMe } from "@/lib/service"
import type { MeDto } from "@/lib/service/HsService"
import { loadOrNull } from "./load-or-null"
import { isStaff, staffRole } from "./staff-role"

/** Asked once per page load. Decides what is shown; the API decides what is allowed. */
export const currentRole = cache(async () => {
  const me = await loadOrNull("your role", getMe() as Promise<MeDto>)
  if (me && !isStaff(me)) redirect("/auth/no-role")
  return staffRole(me)
})

/** False when the role could not be read: the staff version of a page works for everyone. */
export async function isAdmin(): Promise<boolean> {
  return (await currentRole()) === "admin"
}
