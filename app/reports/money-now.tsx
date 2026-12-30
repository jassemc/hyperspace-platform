import { formatHt, formatTtc } from "@/lib/format"
import { collectionFigures, incomeFigures } from "./figures"
import { counted } from "./figures-text"
import { LATE_INVOICES_HREF, sumLate } from "./money"
import { NowCard } from "./report-card"
import type { ReportPeriod } from "./report-period"

const NOT_LOADED = { value: "–", note: "could not be loaded" }

/** As of today: the period is only there to share the two answers with the other cards. */
export async function MoneyNow({ period: { range } }: Readonly<{ period: ReportPeriod }>) {
  const [income, collection] = await Promise.all([
    incomeFigures(range.from, range.to),
    collectionFigures(range.from, range.to),
  ])
  const late = collection && sumLate(collection.late)

  return (
    <NowCard
      figures={[
        {
          label: "Recurring income",
          ...(income
            ? { value: formatHt(income.recurringNowHt), note: `a month, from ${counted(income.activeRecurring, "membership")}` }
            : NOT_LOADED),
        },
        {
          label: "Late invoices",
          href: LATE_INVOICES_HREF,
          ...(late ? { value: formatTtc(late.owedTtc), note: counted(late.count, "invoice") } : NOT_LOADED),
        },
      ]}
    />
  )
}
