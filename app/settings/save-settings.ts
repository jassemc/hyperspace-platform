import { revalidatePath, revalidateTag } from "next/cache"
import { type ActionState, problem } from "@/lib/action-state"
import { STATS_CACHE_TAGS } from "@/lib/cache-tags"
import { updateBusinessSettings } from "@/lib/service"
import type { BusinessSettingsDto, UpdateBusinessSettingsDto } from "@/lib/service/HsService"

const ADDRESS_PARTS = ["street", "zip", "city", "country"] as const

/** Only the fields that differ from what the form opened with: another admin may have changed the rest since. */
export function changes(fields: UpdateBusinessSettingsDto, before: BusinessSettingsDto): UpdateBusinessSettingsDto {
  const same = (name: string) => {
    if (name === "address") return ADDRESS_PARTS.every((part) => (fields.address?.[part] ?? "") === (before.address?.[part] ?? ""))
    const key = name as Exclude<keyof UpdateBusinessSettingsDto, "address">
    return (fields[key] ?? null) === (before[key] ?? null)
  }
  return Object.fromEntries(Object.entries(fields).filter(([name]) => !same(name)))
}

/** Business and Billing are two forms over one row of settings. */
export async function saveSettings(changed: UpdateBusinessSettingsDto, fallback: string): Promise<ActionState> {
  if (Object.keys(changed).length === 0) return { success: true }
  try {
    await updateBusinessSettings(changed)
    revalidateTag(STATS_CACHE_TAGS.businessSettings)
    revalidatePath("/settings/business")
    revalidatePath("/settings/billing")
    return { success: true }
  } catch (error) {
    return problem(error, fallback)
  }
}
