import { loadOrNull } from "@/lib/auth/load-or-null"
import { formatSum } from "@/lib/format"
import { getAnalyticsRoomTypes } from "@/lib/service"
import { hasBars } from "./bar-math"
import { SplitRowBars } from "./bars"
import { ReportCard } from "./report-card"
import type { ReportPeriod } from "./report-period"
import { reportToday } from "./report-today"
import { bookedHours, daysCounted, hours, spaceRange, usedShare } from "./space"

export async function RoomTypesSection({ period }: Readonly<{ period: ReportPeriod }>) {
  const range = spaceRange(period, await reportToday())
  const types = range ? await loadOrNull("how the rooms are used", getAnalyticsRoomTypes(range)) : []
  const bars = types?.map((type) => ({
    id: type.resourceTypeId,
    label: type.name,
    parts: [type.paidHours, type.creditHours, type.freeHours],
    total: Math.max(type.bookableHours, bookedHours(type)),
  }))

  return (
    <ReportCard
      title="Rooms by type"
      subtitle={`Hours booked ${daysCounted(period)}, split into Paid, Credits and Free. A no-show counts as used. Hours covered by credits or given free bring no income. The bar is drawn against the hours that could be booked.`}
      wide
      chart={bars && hasBars(bars) && <SplitRowBars legend={["Paid", "Credits", "Free"]} rows={bars} />}
      table={{
        headers: ["Type", "Rooms", "Booked hours", "Bookable hours", "Share used", "Paid", "Credits", "Free", "Income HT"],
        rows: types?.map((type) => [
          type.name,
          String(type.rooms),
          hours(bookedHours(type)),
          type.blockedHours > 0
            ? `${hours(type.bookableHours)} (${hours(type.blockedHours)} blocked)`
            : hours(type.bookableHours),
          usedShare(type),
          hours(type.paidHours),
          hours(type.creditHours),
          hours(type.freeHours),
          formatSum(type.incomeHt),
        ]),
        emptyMessage: range ? "There is no room to book." : "No day of this period is over yet.",
      }}
    />
  )
}
