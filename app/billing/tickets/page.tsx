import type { Metadata } from "next"
import { Download } from "lucide-react"
import { periodOf, periodText } from "@/app/billing/expenses/expense-values"
import { ListHeader } from "@/components/list-page"
import { Button } from "@/components/ui/button"
import { loadOrNull } from "@/lib/auth/load-or-null"
import { currentRole } from "@/lib/auth/role"
import { businessToday } from "@/lib/format"
import { loadPage } from "@/lib/load-page"
import { firstParam, pageQuery, resolveSearchParams, type ListPageProps } from "@/lib/search-params"
import { getListInvoices, getTicketReport } from "@/lib/service"
import type { InvoiceDto, TicketReportDto } from "@/lib/service/HsService"
import { TicketList } from "./ticket-list"
import { TicketTotals } from "./ticket-totals"

export const metadata: Metadata = { title: "Tickets" }

export default async function TicketsPage({ searchParams }: Readonly<ListPageProps>) {
  const params = await resolveSearchParams(searchParams)
  const { limit, offset, q } = pageQuery(params)
  // The API counts days in Tunis, wherever the reader is.
  const today = businessToday()
  const period = periodOf(
    { month: firstParam(params.month), from: firstParam(params.from), to: firstParam(params.to) },
    today,
  )

  // Undefined for everyone but an admin: the API refuses them the sums. Null when they could not be loaded.
  const loadReport = async () => {
    if ((await currentRole()) !== "admin") return undefined
    return loadOrNull<TicketReportDto>("the ticket report", getTicketReport(period))
  }

  const [role, { results, total }, report] = await Promise.all([
    currentRole(),
    loadPage<InvoiceDto>(
      "tickets",
      getListInvoices({ kind: "ticket", issuedFrom: period.from, issuedTo: period.to, q, limit, offset, sort: "DESC" }),
    ),
    loadReport(),
  ])
  const dates = periodText(period, today)
  const sold = report && (report.sales.count > 0 || report.deposits.count > 0) ? report : null

  return (
    <div className="w-full pt-6 pb-8">
      <ListHeader title="Tickets">
        {sold && (
          <Button asChild size="touch">
            <a href={`/api/tickets/download?${new URLSearchParams({ ...period })}`}>
              <Download aria-hidden className="size-4" />
              Download for Excel
            </a>
          </Button>
        )}
      </ListHeader>
      <TicketList tickets={results} count={total} role={role} period={period} today={today} />
      {sold && <TicketTotals report={sold} dates={dates} />}
      {report === null && (
        <p className="mx-4 border-t py-6 text-destructive">The totals could not be loaded. Reload to try again.</p>
      )}
    </div>
  )
}
