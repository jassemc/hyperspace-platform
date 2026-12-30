import { OPPORTUNITY_INTEREST_LABELS } from "@/app/community/opportunities/opportunity-meta"
import { SectionTitle } from "@/app/today/section"
import type { OpportunityMonthDto } from "@/lib/service/HsService"
import { PairedBars, RowBars } from "./bars"
import { opportunityFigures } from "./figures"
import { capitalised, FIGURES_FAILED, shareText } from "./figures-text"
import { firstContactAfter, wonAfter } from "./people"
import { lastSixMonths, monthYear } from "./report-range"
import { reportToday } from "./report-today"
import { SummaryTable } from "./summary-table"

const NONE = "No opportunity arrived in the last six months."

export async function OpportunitySections() {
  const { range, current, label } = lastSixMonths(await reportToday())
  const figures = await opportunityFigures(range.from, range.to)

  return (
    <div className="space-y-10">
      <ByMonth months={figures?.months} current={current} label={label} />
      <Breakdown
        title="By source"
        subtitle="How people found us, over the last six months together."
        name="Source"
        rows={figures?.bySource.map(({ source, arrived, won }) => ({
          id: source ?? "",
          label: source ? capitalised(source) : "Not recorded",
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
          label: OPPORTUNITY_INTEREST_LABELS[interest] ?? interest,
          arrived,
          won,
        }))}
      />
      <section className="px-4">
        <SectionTitle as="h3">How fast we answer</SectionTitle>
        <p className="text-muted-foreground">Opportunities that arrived in the last six months.</p>
        {figures ? (
          <div className="space-y-1 pt-2 text-lg font-semibold">
            <p>{firstContactAfter(figures.hoursToFirstContact, figures.contactedCounted)}</p>
            <p>{wonAfter(figures.daysToWon, figures.wonCounted)}</p>
          </div>
        ) : (
          <p className="pt-3 text-destructive">{FIGURES_FAILED}</p>
        )}
      </section>
    </div>
  )
}

function ByMonth({
  months,
  current,
  label,
}: Readonly<{ months: OpportunityMonthDto[] | undefined; current: string; label: (month: string) => string }>) {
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
        label(month),
        String(arrived),
        String(won),
        String(lost),
        String(open),
        shareText(won, arrived),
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
              note: `${shareText(won, arrived)} won`,
            }))}
          />
        )
      }
      rows={rows?.map(({ label, arrived, won }) => [label, String(arrived), String(won), shareText(won, arrived)])}
    />
  )
}
