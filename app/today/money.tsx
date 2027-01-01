import { Suspense, type ReactNode } from "react"
import Link from "next/link"
import { SparkChart, type Spark } from "@/components/spark"
import { CardArrow } from "@/components/stat-card"
import { Skeleton } from "@/components/ui/skeleton"
import { isAdmin } from "@/lib/auth/role"
import { chargeStats, dailyReceived, dailySpent, expenseStats, invoiceStats, paymentStats } from "@/lib/cached-stats"
import { businessToday, formatAmount, formatPriceHt } from "@/lib/format"
import { primaryTimeZone } from "@/lib/locations"
import { cn } from "@/lib/utils"
import { moneyPeriods } from "./money-periods"
import { SectionTitle } from "./section"

/** The owner's figures. Nothing at all for staff. */
export async function Money() {
  if (!(await isAdmin())) return null
  const periods = moneyPeriods(businessToday(await primaryTimeZone()))

  return (
    <section className="px-4 pt-8 max-md:pb-6 md:px-8">
      <SectionTitle>Money in {periods.month}</SectionTitle>
      <Suspense fallback={<Skeleton className="mt-3 h-52 w-full max-xl:h-107 max-md:h-190" />}>
        <Figures periods={periods} />
      </Suspense>
    </section>
  )
}

async function Figures({ periods }: Readonly<{ periods: ReturnType<typeof moneyPeriods> }>) {
  const { soFar, before: sameDaysBefore, today } = periods
  const [received, receivedToday, before, invoices, charges, spent, spentToday, receivedDays, spentDays] = await Promise.all([
    paymentStats(soFar.from, soFar.to),
    paymentStats(today.from, today.to),
    paymentStats(sameDaysBefore.from, sameDaysBefore.to),
    invoiceStats(),
    chargeStats(),
    expenseStats(soFar.from, soFar.to),
    expenseStats(today.from, today.to),
    dailyReceived(soFar.from, soFar.to),
    dailySpent(soFar.from, soFar.to),
  ])

  return (
    <div className="mt-3 grid gap-3 md:grid-cols-2 md:gap-4 xl:grid-cols-[1.5fr_1.15fr_1fr_1fr]">
      <Figure
        title="Received"
        href={`/billing/payments?month=${today.to.slice(0, 7)}`}
        amount={received?.receivedTtc}
        className="bg-foreground text-background"
        spark={receivedDays ? { kind: "line", values: receivedDays } : undefined}
        sparkClassName="text-chart-5"
      >
        <span className="block font-semibold">
          {receivedToday ? `${formatPriceHt(receivedToday.receivedTtc)} today` : "Today could not be loaded"}
        </span>
        <span className="block">
          {before ? `${formatPriceHt(before.receivedTtc)} ${periods.beforeLabel}` : "Last month could not be loaded"}
        </span>
      </Figure>
      <Figure title="To collect" href="/billing/invoices?status=sent" amount={invoices?.outstandingTtc} className="bg-tint" spark={invoices ? collectSpark(invoices) : undefined}>
        {!!invoices?.overdueCount && (
          <Link href="/billing/invoices?status=overdue" prefetch={false} className="relative underline underline-offset-3">
            {formatPriceHt(invoices.overdueTtc)} is overdue
          </Link>
        )}
      </Figure>
      <Figure title="Ready to invoice" href="/billing/charges?status=uninvoiced" amount={charges ? Math.round(charges.uninvoicedTtc * 100) / 100 : undefined} unit="TND TTC" className="bg-accent" />
      <Figure title="Spent" href="/billing/expenses" amount={spent?.spent} className="bg-secondary" spark={spentDays ? { kind: "bars", values: spentDays } : undefined}>
        {spentToday ? `${formatPriceHt(spentToday.spent)} today` : "Today could not be loaded"}
      </Figure>
    </div>
  )
}

/** What is still to come, and in red what is late. */
const collectSpark = ({ outstandingTtc, overdueTtc }: { outstandingTtc: number; overdueTtc: number }): Spark => ({
  kind: "split",
  parts: [outstandingTtc - overdueTtc, overdueTtc],
  fills: ["bg-chart-1", "bg-destructive"],
})

/** The whole tile opens the list; a link in the last line stays on top of it. */
function Figure({
  title,
  href,
  amount,
  unit = "TND",
  className,
  spark,
  sparkClassName,
  children,
}: Readonly<{
  title: string
  href: string
  amount: number | undefined
  unit?: string
  className: string
  spark?: Spark
  sparkClassName?: string
  children?: ReactNode
}>) {
  return (
    <div className={cn("group/stat relative flex flex-col md:min-h-44 rounded-xl p-5", className)}>
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-semibold">
          <Link
            href={href}
            prefetch={false}
            className="after:absolute after:inset-0 after:rounded-xl hover:underline focus-visible:outline-none focus-visible:after:outline-3 focus-visible:after:-outline-offset-4"
          >
            {title}
          </Link>
        </h3>
        <CardArrow className="border-current/25" />
      </div>
      {amount === undefined ? (
        <p className="pt-2">Could not load this figure. Reload to try again.</p>
      ) : (
        <>
          <p className="text-[2rem] leading-tight font-extrabold tracking-[-0.03em] tabular-nums">
            {formatAmount(amount)} <span className="font-extralight">{unit}</span>
          </p>
          {children && <p>{children}</p>}
          {spark && (
            <div className="mt-auto pt-4">
              <SparkChart spark={spark} className={sparkClassName} />
            </div>
          )}
        </>
      )}
    </div>
  )
}
