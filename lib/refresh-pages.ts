import { revalidateTag } from "next/cache"
import { STATS_CACHE_TAGS, type StatsCacheTag } from "@/lib/cache-tags"

/** Nothing is stored under it: naming any tag makes Next.js send the open page again with the answer of a save. */
const OPEN_PAGE = "open-page"

/**
 * Figures almost any save can move: the status of a person or a company follows their bookings, visits, charges
 * and memberships. Only those on the open page are asked again, so naming them all costs nothing elsewhere.
 */
const FIGURES: StatsCacheTag[] = [
  STATS_CACHE_TAGS.members,
  STATS_CACHE_TAGS.companies,
  STATS_CACHE_TAGS.memberships,
  STATS_CACHE_TAGS.payments,
  STATS_CACHE_TAGS.invoices,
  STATS_CACHE_TAGS.charges,
  STATS_CACHE_TAGS.expenses,
]

/** Kept for every page, by the menu or the forms, so a save names the ones it changes. */
type KeptForMenu = "bookings" | "opportunities" | "resourceTypes" | "locations" | "rooms" | "businessSettings"

/**
 * After a save: the open page comes back fresh with the answer, and no page visited before is shown from memory.
 * Call it once, and do not call `router.refresh()` after a save that succeeded: that loads the page a second time.
 *
 * Do not use `revalidatePath` for this. It also drops everything kept for the menu, which is then asked again after
 * each save.
 */
export function refreshPages(...changed: KeptForMenu[]) {
  for (const tag of [OPEN_PAGE, ...FIGURES, ...changed.map((name) => STATS_CACHE_TAGS[name])]) revalidateTag(tag)
}
