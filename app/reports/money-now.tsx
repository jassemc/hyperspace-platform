import { collectionFigures, incomeFigures } from "./figures"
import { LATE_INVOICES_HREF } from "./money"
import { lateInvoicesNow, recurringIncomeNow } from "./now-figures"
import { NowCard } from "./report-card"
import type { ReportPeriod } from "./report-period"
import { wholeMonths } from "./report-range"
import { reportToday } from "./report-today"

/** As of today: the period is only there to share an answer with the other cards. */
export async function MoneyNow({ period: { range } }: Readonly<{ period: ReportPeriod }>) {
  const lastYear = wholeMonths(await reportToday(), 12)
  const [income, collection] = await Promise.all([
    incomeFigures(lastYear.from, lastYear.to),
    collectionFigures(range.from, range.to),
  ])

  return <NowCard figures={[recurringIncomeNow(income), { ...lateInvoicesNow(collection), href: LATE_INVOICES_HREF }]} />
}
