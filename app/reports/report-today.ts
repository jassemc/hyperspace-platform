import { cache } from "react"
import { businessToday } from "@/lib/format"
import { primaryTimeZone } from "@/lib/locations"

/** Today where the space is. Apart from report-range.ts, which client components of Billing import too. */
export const reportToday = cache(async () => businessToday(await primaryTimeZone()))
