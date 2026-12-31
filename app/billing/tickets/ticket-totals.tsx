import { formatSum } from "@/lib/format"
import type { TicketReportDto, TicketReportSumDto } from "@/lib/service/HsService"

/**
 * What the accountant needs of the days, whatever is searched for in the list. A ticket can be in
 * both sums that an invoice counts too, so neither is ever taken off the sales.
 */
export function TicketTotals({ report, dates }: Readonly<{ report: TicketReportDto; dates: string }>) {
  const { sales, deposits, replacedByInvoice, replacedEarlierInvoice } = report
  const onInvoice = replacedByInvoice.count > 0 || replacedEarlierInvoice.count > 0
  const inBoth = replacedByInvoice.count > 0 && replacedEarlierInvoice.count > 0
  return (
    <section aria-labelledby="ticket-totals" className="mx-4 mt-3 space-y-3 rounded-xl border bg-muted/50 px-4 py-3">
      <div>
        <h2 id="ticket-totals" className="font-bold">All receipts, {dates}</h2>
        <p className="text-sm text-muted-foreground">Refund receipts are already taken off.</p>
      </div>
      <Sum label="Sales" sum={sales} strong />
      {deposits.count > 0 && <Sum label="Deposits, not part of the sales" sum={deposits} strong />}
      {onInvoice && (
        <div className="space-y-3 border-t pt-3">
          <p className="text-sm text-muted-foreground">
            These are also on an invoice, and still counted in the sales above.{inBoth && " A receipt can be in both."}
          </p>
          {replacedByInvoice.count > 0 && <Sum label="Replaced by an invoice" sum={replacedByInvoice} />}
          {replacedEarlierInvoice.count > 0 && (
            <Sum label="Replaced an invoice of an earlier month" sum={replacedEarlierInvoice} />
          )}
        </div>
      )}
    </section>
  )
}

function Sum({ label, sum, strong = false }: Readonly<{ label: string; sum: TicketReportSumDto; strong?: boolean }>) {
  return (
    <div className={strong ? undefined : "text-sm"}>
      <h3 className={strong ? "font-semibold" : undefined}>{label}</h3>
      <dl className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
        <Figure label="HT" amount={sum.ht} />
        <Figure label="VAT" amount={sum.vat} />
        <Figure label="Total" amount={sum.ttc} />
      </dl>
    </div>
  )
}

function Figure({ label, amount }: Readonly<{ label: string; amount: number }>) {
  return (
    <div className="flex gap-2">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-semibold tabular-nums">{formatSum(amount)}</dd>
    </div>
  )
}
