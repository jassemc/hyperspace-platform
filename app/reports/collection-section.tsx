import { formatSum } from "@/lib/format"
import type { LateInvoicesDto } from "@/lib/service/HsService"
import { hasBars } from "./bar-math"
import { RowBars } from "./bars"
import { collectionFigures } from "./figures"
import { counted } from "./figures-text"
import { LATE_INVOICES_HREF, paidAfter } from "./money"
import { ReportCard } from "./report-card"
import type { ReportPeriod } from "./report-period"

const LATE_BY: Record<LateInvoicesDto["age"], string> = {
  "1-30": "1 to 30 days",
  "31-60": "31 to 60 days",
  "61+": "More than 60 days",
}

/** As of today: the period is only there to share the answer with the other cards. */
export async function LateInvoicesSection({ period: { range } }: Readonly<{ period: ReportPeriod }>) {
  const collection = await collectionFigures(range.from, range.to)
  const late = collection && (collection.late.some(({ count }) => count > 0) ? collection.late : [])

  return (
    <ReportCard
      title="Late invoices by age"
      subtitle="Now. Late is counted from each invoice's own due date."
      link={{ href: LATE_INVOICES_HREF, label: "Overdue invoices" }}
      chart={
        late &&
        hasBars([{ parts: late.map(({ owedTtc }) => owedTtc) }]) && (
          <RowBars rows={late.map(({ age, owedTtc }) => ({ id: age, label: LATE_BY[age], value: owedTtc }))} />
        )
      }
      table={{
        headers: ["Late by", "Invoices", "Owed TTC"],
        rows: late?.map(({ age, count, owedTtc }) => [LATE_BY[age], String(count), formatSum(owedTtc)]),
        emptyMessage: "No invoice is late.",
      }}
    />
  )
}

export async function DaysToPaySection({ period: { range } }: Readonly<{ period: ReportPeriod }>) {
  const collection = await collectionFigures(range.from, range.to)
  const figure = collection && paidAfter(collection.averageDaysToPay)

  return (
    <ReportCard
      title="Days to pay"
      subtitle="From the day an invoice was issued to the payment that completed it."
      figure={figure}
      figureNote={figure ? `${counted(collection.invoicesCounted, "invoice")} paid in the period, receipts left out` : undefined}
      // There is never a list: only the message that takes the place of the figure.
      table={
        figure
          ? undefined
          : { headers: [], rows: collection && [], emptyMessage: "No invoice was fully paid in this period." }
      }
    />
  )
}
