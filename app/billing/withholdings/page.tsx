import type { Metadata } from "next"
import Link from "next/link"
import { Download } from "lucide-react"
import type { DateRange } from "@/app/reports/report-range"
import { LOAD_FAILED } from "@/app/today/section"
import { ListHeader } from "@/components/list-page"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { loadOrNull } from "@/lib/auth/load-or-null"
import { currentRole } from "@/lib/auth/role"
import { businessToday, dayKey, formatCalendarDate, formatSum } from "@/lib/format"
import { firstParam, resolveSearchParams, type ListPageProps } from "@/lib/search-params"
import { getListWithholdings } from "@/lib/service"
import type { WithholdingReportDto } from "@/lib/service/HsService"
import { DEFAULT_TIMEZONE } from "@/lib/timezone"
import { namedPeriods, periodOf } from "./period"
import { PeriodFilter } from "./period-filter"

export const metadata: Metadata = { title: "Retenue à la source" }

export default async function WithholdingsPage({ searchParams }: Readonly<ListPageProps>) {
  const [params, role] = await Promise.all([resolveSearchParams(searchParams), currentRole()])
  if (role !== "admin") {
    return (
      <div className="w-full pt-6 pb-8">
        <ListHeader title="Retenue à la source" />
        <p className="max-w-prose px-4 text-lg">
          {role === "staff"
            ? "Only admins can open this list."
            : "Your account could not be checked, so this list stays closed. Reload to try again."}
        </p>
      </div>
    )
  }

  const today = businessToday()
  const period = periodOf(firstParam(params.from), firstParam(params.to), today)
  const report = await loadOrNull<WithholdingReportDto>("the retenues à la source", getListWithholdings(period))

  return (
    <div className="w-full pt-6 pb-8">
      <ListHeader title="Retenue à la source">
        {report && report.rows.length > 0 && (
          <Button asChild size="touch">
            <a href={`/api/withholdings/download?${new URLSearchParams({ ...period })}`}>
              <Download aria-hidden className="size-4" />
              Download for Excel
            </a>
          </Button>
        )}
      </ListHeader>
      <p className="max-w-prose px-4 pb-6 text-muted-foreground">
        Tax your clients kept back and paid for you, by the day it was recorded. Your accountant takes it off your own tax.
      </p>
      <PeriodFilter period={period} named={namedPeriods(today)} />
      {report ? <Withholdings report={report} period={period} /> : <p className="mx-4 border-t py-6 text-destructive">{LOAD_FAILED}</p>}
    </div>
  )
}

function Withholdings({ report, period }: Readonly<{ report: WithholdingReportDto; period: DateRange }>) {
  if (report.rows.length === 0) {
    return (
      <p className="mx-4 border-t py-6 text-muted-foreground">
        Nothing was withheld from {formatCalendarDate(period.from)} to {formatCalendarDate(period.to)}.
      </p>
    )
  }
  return (
    <div className="mx-4 rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Date</TableHead>
            <TableHead>Client</TableHead>
            <TableHead>Invoice</TableHead>
            <TableHead>Certificate number</TableHead>
            <TableHead className="text-right">Amount</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {report.rows.map((row) => (
            <TableRow key={row.id}>
              <TableCell>{formatCalendarDate(dayKey(row.paidAt, DEFAULT_TIMEZONE))}</TableCell>
              <TableCell>{row.customerName}</TableCell>
              <TableCell>
                <Link href={`/billing/invoices/${row.invoiceId}`} className="font-semibold underline underline-offset-4">
                  {row.invoiceNumber}
                </Link>
              </TableCell>
              <TableCell>{row.certificateNumber}</TableCell>
              <TableCell className="text-right tabular-nums">{formatSum(row.amount)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
        <TableFooter>
          <TableRow>
            <TableCell colSpan={4} className="font-bold">Total</TableCell>
            <TableCell className="text-right font-bold tabular-nums">{formatSum(report.total)}</TableCell>
          </TableRow>
        </TableFooter>
      </Table>
    </div>
  )
}
