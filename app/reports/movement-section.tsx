import { PairedBars } from "./bars"
import { movementFigures } from "./figures"
import { signed } from "./figures-text"
import { lastSixMonths, monthYear } from "./report-range"
import { reportToday } from "./report-today"
import { SummaryTable } from "./summary-table"

export async function MovementSection() {
  const { range, current, label } = lastSixMonths(await reportToday())
  const months = await movementFigures(range.from, range.to)
  const moved =
    months && (months.some(({ started, ended, activeAtEnd }) => started || ended || activeAtEnd) ? months : [])

  return (
    <SummaryTable
      title="Memberships started and ended"
      subtitle="Every membership, as the Memberships page lists them. Day passes are not counted."
      emptyMessage="No memberships in the last six months."
      headers={["Month", "Started", "Ended", "Net", "Active at the end"]}
      chart={
        moved && (
          <PairedBars
            unit="count"
            legend={["Started", "Ended"]}
            rows={moved.map(({ month, started, ended }) => ({
              label: monthYear(month),
              first: started,
              second: ended,
              unfinished: month === current,
            }))}
          />
        )
      }
      rows={moved?.map(({ month, started, ended, activeAtEnd }) => [
        label(month),
        String(started),
        String(ended),
        signed(started - ended),
        String(activeAtEnd),
      ])}
    />
  )
}
