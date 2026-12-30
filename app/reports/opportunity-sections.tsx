import { OPPORTUNITY_INTEREST_LABELS } from "@/app/community/opportunities/opportunity-meta"
import { hasBars } from "./bar-math"
import { PairedBars, RowBars } from "./bars"
import { opportunityFigures } from "./figures"
import { capitalised, shareText } from "./figures-text"
import { firstContact, sumOpportunities, timeToWon } from "./people"
import { FigureRow, ReportCard } from "./report-card"
import { monthLabel, shortMonthLabel, type ReportPeriod } from "./report-period"

const NONE = "No opportunity arrived in this period."

export async function ByMonthSection({ period }: Readonly<{ period: ReportPeriod }>) {
  const { range, current } = period
  const months = (await opportunityFigures(range.from, range.to))?.months
  const busy = months && (months.some(({ arrived }) => arrived > 0) ? months : [])
  const total = months && sumOpportunities(months)
  const label = shortMonthLabel(period)
  const longLabel = monthLabel(period)

  return (
    <ReportCard
      title="Opportunities by month"
      subtitle="By the month they arrived, and where they stand today."
      wide
      link={{ href: "/community/opportunities", label: "Opportunities" }}
      figure={total && `${total.arrived} arrived`}
      figureNote={total && `${total.won} won, ${total.lost} lost`}
      chart={
        busy &&
        hasBars(busy.map(({ arrived }) => ({ parts: [arrived] }))) && (
          <PairedBars
            unit="count"
            legend={["Arrived", "Won"]}
            rows={busy.map(({ month, arrived, won }) => ({
              label: label(month),
              longLabel: longLabel(month),
              first: arrived,
              second: won,
              unfinished: month === current,
            }))}
          />
        )
      }
      table={{
        headers: ["Month", "Arrived", "Won", "Lost", "Open", "Won share"],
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
      subtitle="How people found us, over the whole period together."
      name="Source"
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
      subtitle="The whole period together."
      name="Interest"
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
      subtitle="Opportunities that arrived in this period."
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
    <ReportCard
      title={title}
      subtitle={subtitle}
      chart={
        rows &&
        hasBars([{ parts: rows.map(({ arrived }) => arrived) }]) && (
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
      table={{
        headers: [name, "Arrived", "Won", "Won share"],
        rows: rows?.map(({ label, arrived, won }) => [label, String(arrived), String(won), shareText(won, arrived)]),
        emptyMessage: NONE,
      }}
    />
  )
}
