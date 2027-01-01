import type { MeDto } from "@/lib/service/HsService"

export type StaffRole = "admin" | "staff"

/** A customer can have an account too, but the back office is not for them. */
export const isStaff = ({ roleType }: Pick<MeDto, "roleType">) => ["STAFF", "ADMIN", "SUPER_ADMIN"].includes(roleType)

/** Null when the account could not be read, so a page can say that instead of refusing an admin. */
export function staffRole(me: Pick<MeDto, "roleType"> | null): StaffRole | null {
  if (!me) return null
  return me.roleType === "ADMIN" || me.roleType === "SUPER_ADMIN" ? "admin" : "staff"
}
