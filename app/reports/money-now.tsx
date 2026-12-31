import { collectionFigures, incomeFigures } from "./figures"
import { LATE_INVOICES_HREF } from "./money"
import { lateInvoicesNow, recurringIncomeNow } from "./now-figures"
import { NowCard } from "./report-card"
import type { ReportPeriod } from "./report-period"

/** As of today: the period is only there to share the two answers with the other cards. */
export async function MoneyNow({ period: { range } }: Readonly<{ period: ReportPeriod }>) {
  const [income, collection] = await Promise.all([
    incomeFigures(range.from, range.to),
    collectionFigures(range.from, range.to),
  ])

  return <NowCard figures={[recurringIncomeNow(income), { ...lateInvoicesNow(collection), href: LATE_INVOICES_HREF }]} />
}
