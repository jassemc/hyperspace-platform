import { loadOrNull } from "@/lib/auth/load-or-null"
import { businessToday, formatSum } from "@/lib/format"
import { getAnalyticsCollection } from "@/lib/service"
import type { CollectionDto, LateInvoicesDto } from "@/lib/service/HsService"
import { RowBars } from "./bars"
import { paidAfter } from "./money"
import { wholeMonths } from "./report-range"
import { SummaryTable } from "./summary-table"

const MONTHS = 6

const LATE_BY: Record<LateInvoicesDto["age"], string> = {
  "1-30": "1 to 30 days",
  "31-60": "31 to 60 days",
  "61+": "More than 60 days",
}

export async function CollectionSection() {
  const collection = await loadOrNull(
    "getting paid",
    getAnalyticsCollection(wholeMonths(businessToday(), MONTHS)) as Promise<CollectionDto>,
  )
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
