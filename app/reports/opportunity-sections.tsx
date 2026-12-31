import { OPPORTUNITY_INTEREST_LABELS } from "@/app/community/opportunities/opportunity-meta"
import { hasBars } from "./bar-math"
import { SplitList, TrendChart } from "./bars"
import { opportunityFigures } from "./figures"
import { capitalised, shareText } from "./figures-text"
import { firstContact, sumOpportunities, timeToWon } from "./people"
import { FigureRow, ReportCard } from "./report-card"
import { monthLabel, type ReportPeriod } from "./report-period"
import { stepHeader, trendRows } from "./trend-rows"

const NONE = "No opportunity arrived in this period."

export async function ByMonthSection({ period }: Readonly<{ period: ReportPeriod }>) {
  const { range } = period
  const months = (await opportunityFigures(range.from, range.to))?.months
  const busy = months && (months.some(({ arrived }) => arrived > 0) ? months : [])
  const total = months && sumOpportunities(months)
  const trend = busy && trendRows(busy, period, ({ arrived, won }) => [arrived, won])
  const longLabel = monthLabel(period)

  return (
    <ReportCard
      title="Opportunities"
      wide
      link={{ href: "/community/opportunities", label: "Opportunities" }}
      figure={total && `${total.arrived} arrived`}
      figureNote={total && `${total.won} won, ${total.lost} lost`}
      chart={trend && hasBars(trend) && <TrendChart unit="count" legend={["Arrived", "Won"]} rows={trend} />}
      table={{
        headers: [stepHeader(period), "Arrived", "Won", "Lost", "Open", "Won share"],
        rows: busy?.map(({ month, arrived, won, lost, open }) => [
          longLabel(month),
          String(arrived),
          String(won),
          String(lost),
          String(open),
          shareText(won, arrived),
        ]),
        emptyMessage: NONE,
      }}
    />
  )
}

export async function BySourceSection({ period: { range } }: Readonly<{ period: ReportPeriod }>) {
  const figures = await opportunityFigures(range.from, range.to)
  return (
    <Breakdown
      title="By source"
      rows={figures?.bySource.map(({ source, arrived, won }) => ({
        id: source ?? "",
        label: source ? capitalised(source) : "Not recorded",
        arrived,
        won,
      }))}
    />
  )
}

export async function ByInterestSection({ period: { range } }: Readonly<{ period: ReportPeriod }>) {
  const figures = await opportunityFigures(range.from, range.to)
  return (
    <Breakdown
      title="What people ask for"
      rows={figures?.byInterest.map(({ interest, arrived, won }) => ({
        id: interest,
        label: OPPORTUNITY_INTEREST_LABELS[interest] ?? interest,
        arrived,
        won,
      }))}
    />
  )
}

export async function HowFastSection({ period: { range } }: Readonly<{ period: ReportPeriod }>) {
  const figures = await opportunityFigures(range.from, range.to)
  const arrived = figures?.months.some((month) => month.arrived > 0)

  return (
    <ReportCard
      title="How fast we answer"
      wide
      // There is never a list: only the message that takes the place of the figures.
      table={arrived ? undefined : { headers: [], rows: figures && [], emptyMessage: NONE }}
    >
      {figures && arrived && (
        <FigureRow
          figures={[
            firstContact(figures.hoursToFirstContact, figures.contactedCounted),
            timeToWon(figures.daysToWon, figures.wonCounted),
          ]}
        />
      )}
    </ReportCard>
  )
}

function Breakdown({
  title,
  rows,
}: Readonly<{
  title: string
  rows: { id: string; label: string; arrived: number; won: number }[] | undefined
}>) {
  return (
    <ReportCard
      title={title}
      chart={
        rows && (
          <SplitList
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
      table={{
        headers: [],
        rows: rows?.map(({ id }) => [id]),
        emptyMessage: NONE,
      }}
    />
  )
}
