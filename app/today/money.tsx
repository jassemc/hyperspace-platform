import { Suspense, type ReactNode } from "react"
import Link from "next/link"
import { Skeleton } from "@/components/ui/skeleton"
import { loadOrNull } from "@/lib/auth/load-or-null"
import { isAdmin } from "@/lib/auth/role"
import { businessToday, formatAmount, formatPriceHt } from "@/lib/format"
import { primaryTimeZone } from "@/lib/locations"
import { getChargeStats, getExpenseStats, getInvoiceStats, getPaymentStats } from "@/lib/service"
import type { ChargeStatsDto, ExpenseStatsDto, InvoiceStatsDto, PaymentStatsDto } from "@/lib/service/HsService"
import { cn } from "@/lib/utils"
import { moneyPeriods } from "./money-periods"
import { SectionTitle } from "./section"

/** The owner's figures. Nothing at all for staff. */
export async function Money() {
  if (!(await isAdmin())) return null
  const periods = moneyPeriods(businessToday(await primaryTimeZone()))

  return (
    <section className="px-4 pt-8 md:px-8">
      <SectionTitle>Money in {periods.month}</SectionTitle>
      <Suspense fallback={<Skeleton className="mt-3 h-28 w-full max-xl:h-56 max-md:h-105" />}>
        <Figures periods={periods} />
      </Suspense>
    </section>
  )
}

async function Figures({ periods }: Readonly<{ periods: ReturnType<typeof moneyPeriods> }>) {
  const { to: today } = periods.soFar
  const [received, before, invoices, charges, spent, spentToday] = await Promise.all([
    loadOrNull("money received", getPaymentStats(periods.soFar) as Promise<PaymentStatsDto>),
    loadOrNull("money received last month", getPaymentStats(periods.before) as Promise<PaymentStatsDto>),
    loadOrNull("invoice totals", getInvoiceStats() as Promise<InvoiceStatsDto>),
    loadOrNull("charge totals", getChargeStats() as Promise<ChargeStatsDto>),
    loadOrNull("money spent", getExpenseStats(periods.soFar) as Promise<ExpenseStatsDto>),
    loadOrNull("money spent today", getExpenseStats({ from: today, to: today }) as Promise<ExpenseStatsDto>),
  ])

  return (
    <div className="mt-3 grid gap-0.75 overflow-hidden rounded-lg md:grid-cols-2 xl:grid-cols-[1.5fr_1.15fr_1fr_1fr]">
      <Figure
        title="Received"
        href={`/billing/payments?month=${today.slice(0, 7)}`}
        amount={received?.receivedTtc}
        className="bg-foreground text-background"
      >
        {before ? `${formatPriceHt(before.receivedTtc)} ${periods.beforeLabel}` : "Last month could not be loaded"}
      </Figure>
      <Figure title="To collect" href="/billing/invoices?status=sent" amount={invoices?.outstandingTtc} className="bg-tint">
        {invoices?.overdueCount ? (
          <Link href="/billing/invoices?status=overdue" prefetch={false} className="relative underline underline-offset-3">
            {formatPriceHt(invoices.overdueTtc)} is overdue
          </Link>
        ) : (
          "Nothing is overdue"
        )}
      </Figure>
      <Figure title="Ready to invoice" href="/billing/charges?status=uninvoiced" amount={charges?.uninvoicedHt} unit="TND HT" className="bg-accent">
        Not on an invoice yet
      </Figure>
      <Figure title="Spent" href="/billing/expenses" amount={spent?.spent} className="bg-secondary">
        {spentToday ? `${formatPriceHt(spentToday.spent)} today` : "Today could not be loaded"}
      </Figure>
    </div>
  )
}

/** The whole tile opens the list; a link in the last line stays on top of it. */
function Figure({
  title,
  href,
  amount,
  unit = "TND",
  className,
  children,
}: Readonly<{ title: string; href: string; amount: number | undefined; unit?: string; className: string; children: ReactNode }>) {
  return (
    <div className={cn("relative px-4.5 py-4", className)}>
      <h3 className="font-semibold">
        <Link
          href={href}
          prefetch={false}
          className="after:absolute after:inset-0 hover:underline focus-visible:outline-none focus-visible:after:outline-3 focus-visible:after:-outline-offset-4"
        >
          {title}
        </Link>
      </h3>
      {amount === undefined ? (
        <p className="pt-2">Could not load this figure. Reload to try again.</p>
      ) : (
        <>
          <p className="text-[2rem] leading-tight font-extrabold tracking-[-0.03em] tabular-nums">
            {formatAmount(amount)} <span className="font-extralight">{unit}</span>
          </p>
          <p>{children}</p>
        </>
      )}
    </div>
  )
}
