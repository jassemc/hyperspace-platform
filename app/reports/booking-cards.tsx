import { StatCards } from "@/components/stat-cards"
import { CalendarCheckIcon, ClockIcon, XCircleIcon, CoinsIcon } from "lucide-react"
import { formatPriceHt } from "@/lib/format"
import { weekLabels } from "@/lib/stats"
import { bookingStats, bookingTotals } from "@/app/booking/bookings/stats"

export async function BookingCards() {
  const stats = await bookingStats(undefined, undefined, undefined, undefined, undefined)
  const totals = bookingTotals(stats)
  // Unknown is not zero: without stats every figure is a dash.
  const figure = (value: number | undefined) => (value === undefined ? "–" : value)
  const thisWeek = totals.weeks.at(-1)

  return (
    <StatCards
      cards={[
        {
          label: "Bookings taken",
          value: figure(thisWeek?.created),
          unit: "this week",
          icon: CalendarCheckIcon,
          delta: totals.changeIn("created"),
          series: totals.weeks.map((entry) => entry.created),
          seriesLabels: weekLabels(totals.weeks),
          footer: `${figure(stats?.total)} bookings in total`,
        },
        {
          label: "Starting",
          value: figure(thisWeek?.starting),
          unit: "this week",
          icon: ClockIcon,
          delta: totals.changeIn("starting"),
          series: totals.weeks.map((entry) => entry.starting),
          seriesLabels: weekLabels(totals.weeks),
          footer: !stats
            ? "Busiest room unknown"
            : totals.busiestResource
            ? `Busiest room: ${totals.busiestResource.name} (${totals.busiestResource.count})`
            : "No room booked yet",
        },
        {
          label: "Cancelled",
          value: figure(totals.countFor("cancelled")),
          badge: "Released",
          icon: XCircleIcon,
          // The figure that makes a cancellation card mean anything.
          footer: stats ? `${formatPriceHt(totals.valueFor("cancelled"))} released` : "Value released unknown",
        },
        {
          label: "Booked value",
          value: formatPriceHt(stats?.bookedValueHt),
          badge: "HT",
          icon: CoinsIcon,
          series: totals.weeks.map((entry) => entry.bookedValueHt),
          seriesLabels: weekLabels(totals.weeks),
          footer: "Credit-covered bookings count as zero",
        },
      ]}
    />
  )
}
