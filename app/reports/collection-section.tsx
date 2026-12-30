import { formatSum } from "@/lib/format"
import type { LateInvoicesDto } from "@/lib/service/HsService"
import { RowBars } from "./bars"
import { collectionFigures } from "./figures"
import { paidAfter } from "./money"
import { lastSixMonths } from "./report-range"
import { reportToday } from "./report-today"
import { SummaryTable } from "./summary-table"

const LATE_BY: Record<LateInvoicesDto["age"], string> = {
  "1-30": "1 to 30 days",
  "31-60": "31 to 60 days",
  "61+": "More than 60 days",
}

export async function CollectionSection() {
  const { range } = lastSixMonths(await reportToday())
  const collection = await collectionFigures(range.from, range.to)
  const late = collection && (collection.late.some(({ count }) => count > 0) ? collection.late : [])

  return (
    <SummaryTable
      title="Getting paid"
      subtitle="Late is counted from each invoice's own due date."
      figure={collection && paidAfter(collection.averageDaysToPay, collection.invoicesCounted)}
      emptyMessage="No invoice is late."
      headers={["Late by", "Invoices", "Owed TTC"]}
      chart={late && <RowBars rows={late.map(({ age, owedTtc }) => ({ id: age, label: LATE_BY[age], value: owedTtc }))} />}
      rows={late?.map(({ age, count, owedTtc }) => [LATE_BY[age], String(count), formatSum(owedTtc)])}
    />
  )
}
