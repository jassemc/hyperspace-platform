import { loadOrNull } from "@/lib/auth/load-or-null"
import { formatSum } from "@/lib/format"
import { getAnalyticsRoomTypes } from "@/lib/service"
import { SplitRowBars } from "./bars"
import { lastDays } from "./report-range"
import { reportToday } from "./report-today"
import { bookedHours, hours, usedShare } from "./space"
import { SummaryTable } from "./summary-table"

const DAYS = 30

export async function RoomTypesSection() {
  const types = await loadOrNull("how the rooms are used", getAnalyticsRoomTypes(lastDays(await reportToday(), DAYS)))

  return (
    <SummaryTable
      title="Rooms by type"
      subtitle={`The last ${DAYS} days. Paid, Credits and Free are hours. A no-show counts as used. Hours covered by credits or given free bring no income.`}
      emptyMessage="There is no room to book."
      headers={["Type", "Rooms", "Booked hours", "Bookable hours", "Share used", "Paid", "Credits", "Free", "Income HT"]}
      chart={
        types && (
          <SplitRowBars
            legend={["Paid", "Credits", "Free"]}
            rows={types.map((type) => ({
              id: type.resourceTypeId,
              label: type.name,
              parts: [type.paidHours, type.creditHours, type.freeHours],
              total: Math.max(type.bookableHours, bookedHours(type)),
            }))}
          />
        )
      }
      rows={types?.map((type) => [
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
      ])}
    />
  )
}
