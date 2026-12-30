import { OPPORTUNITY_INTEREST_LABELS } from "@/app/community/opportunities/opportunity-meta"
import { LOAD_FAILED, SectionTitle } from "@/app/today/section"
import { loadOrNull } from "@/lib/auth/load-or-null"
import { businessToday } from "@/lib/format"
import { getAnalyticsOpportunities } from "@/lib/service"
import type { OpportunityFiguresDto, OpportunityMonthDto } from "@/lib/service/HsService"
import { PairedBars, RowBars } from "./bars"
import { firstContactAfter, wonAfter, wonShare } from "./people"
import { monthYear, wholeMonths } from "./report-range"
import { SummaryTable } from "./summary-table"

const MONTHS = 6
const NONE = "No opportunity arrived in the last six months."

export async function OpportunitySections() {
  const range = wholeMonths(businessToday(), MONTHS)
  const figures = await loadOrNull(
    "what becomes of opportunities",
    getAnalyticsOpportunities(range) as Promise<OpportunityFiguresDto>,
  )

  return (
    <div className="space-y-10">
      <ByMonth months={figures?.months} current={range.to.slice(0, 7)} />
      <Breakdown
        title="By source"
        subtitle="How people found us, over the last six months together."
        name="Source"
        rows={figures?.bySource.map(({ source, arrived, won }) => ({
          id: source ?? "",
          label: source ?? "Not recorded",
          arrived,
          won,
        }))}
      />
      <Breakdown
        title="What people ask for"
        subtitle="The last six months together."
        name="Interest"
        rows={figures?.byInterest.map(({ interest, arrived, won }) => ({
          id: interest,
          label: OPPORTUNITY_INTEREST_LABELS[interest],
          arrived,
          won,
        }))}
      />
      <section className="px-4">
        <SectionTitle>How fast we answer</SectionTitle>
        <p className="text-muted-foreground">Opportunities that arrived in the last six months.</p>
        {figures ? (
          <div className="space-y-1 pt-2 text-lg font-semibold">
            <p>{firstContactAfter(figures.hoursToFirstContact, figures.contactedCounted)}</p>
            <p>{wonAfter(figures.daysToWon, figures.wonCounted)}</p>
          </div>
        ) : (
          <p className="pt-3 text-destructive">{LOAD_FAILED}</p>
        )}
      </section>
    </div>
  )
}

function ByMonth({ months, current }: Readonly<{ months: OpportunityMonthDto[] | undefined; current: string }>) {
  const busy = months && (months.some(({ arrived }) => arrived > 0) ? months : [])
  return (
    <SummaryTable
      title="Opportunities by month"
      subtitle="By the month they arrived, and where they stand today."
      emptyMessage={NONE}
      headers={["Month", "Arrived", "Won", "Lost", "Open", "Won share"]}
      chart={
        busy && (
          <PairedBars
            unit="count"
            legend={["Arrived", "Won"]}
            rows={busy.map(({ month, arrived, won }) => ({
              label: monthYear(month),
              first: arrived,
              second: won,
              unfinished: month === current,
            }))}
          />
        )
      }
      rows={busy?.map(({ month, arrived, won, lost, open }) => [
        month === current ? `${monthYear(month)}, so far` : monthYear(month),
        String(arrived),
        String(won),
        String(lost),
        String(open),
        wonShare(won, arrived),
      ])}
    />
  )
}

function Breakdown({
  title,
  subtitle,
  name,
  rows,
}: Readonly<{
  title: string
  subtitle: string
  name: string
  rows: { id: string; label: string; arrived: number; won: number }[] | undefined
}>) {
  return (
    <SummaryTable
      title={title}
      subtitle={subtitle}
      emptyMessage={NONE}
      headers={[name, "Arrived", "Won", "Won share"]}
      chart={
        rows && (
          <RowBars
            unit="count"
            rows={rows.map(({ id, label, arrived, won }) => ({
              id,
              label,
              value: arrived,
              note: `${wonShare(won, arrived)} won`,
            }))}
          />
        )
      }
      rows={rows?.map(({ label, arrived, won }) => [label, String(arrived), String(won), wonShare(won, arrived)])}
    />
  )
}
