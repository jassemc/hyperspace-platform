import { getBookingStats } from "@/lib/service"
import type { BookingStatsDto } from "@/lib/service/HsService"
import { cachedStats } from "@/lib/cached-stats"

/** Every booking, for Reports. The list asks for its own counts, which must not lag behind its rows. */
export const bookingStats = cachedStats(
  "stats:bookings",
  (params) => getBookingStats({}, params) as Promise<BookingStatsDto>
)

export { bookingTotals } from "./totals"
