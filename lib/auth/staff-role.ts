import type { MeDto } from "@/lib/service/HsService"

export type StaffRole = "admin" | "staff"

/** Null when the account could not be read, so a page can say that instead of refusing an admin. */
export function staffRole(me: Pick<MeDto, "roleType"> | null): StaffRole | null {
  if (!me) return null
  return me.roleType === "ADMIN" || me.roleType === "SUPER_ADMIN" ? "admin" : "staff"
}
