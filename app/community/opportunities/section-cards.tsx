import { StatCards } from "@/components/stat-cards"
import { opportunityTotals } from "./opportunity-meta"
import { opportunityStats } from "./stats"
import { formatPriceHt } from "@/lib/format"
import { weekLabels } from "@/lib/stats"
import { CoinsIcon, SparklesIcon, TrophyIcon, UsersIcon } from "lucide-react"
import { OPPORTUNITY_STAGE_LABELS } from "./opportunity-meta"

export async function SectionCards() {
  // Counted by the database, and shared with the tab strip when neither is
  // filtered — counting a page of rows here understated every figure past the
  // hundredth lead. This card has no search params to read, so it always
  // asks for the unfiltered pipeline; the four positional undefineds must
  // still line up with table-section.tsx's call for the two to share a
  // cache entry when the table itself is unfiltered.
  const stats = await opportunityStats(undefined, undefined, undefined, undefined)

  const totals = opportunityTotals(stats)
  // Unknown is not zero: without stats every figure is a dash.
  const figure = (value: number | undefined) => (stats && value !== undefined ? value : "–")

  return (
    <StatCards
      cards={[
        {
          // The snapshot: what is in play right now, wherever it came from.
          label: "Open leads",
          value: figure(totals.open),
          unit: "open",
          badge: `${figure(totals.total)} all time`,
          icon: UsersIcon,
          footer: !stats
            ? "Stages unknown"
            : totals.busiestOpen
            ? `Most sit in ${OPPORTUNITY_STAGE_LABELS[totals.busiestOpen.stage]} (${totals.busiestOpen.count})`
            : "Nothing open right now",
        },
        {
          // The series plots what the figure counts: leads opened, by week.
          label: "New leads",
          value: figure(totals.weeks.at(-1)?.created),
          unit: "this week",
          icon: SparklesIcon,
          delta: totals.changeIn("created"),
          series: totals.weeks.map((entry) => entry.created),
          seriesLabels: weekLabels(totals.weeks),
          footer: "Opened over the last eight weeks",
        },
        {
          label: "Won",
          value: figure(totals.weeks.at(-1)?.won),
          unit: "this week",
          icon: TrophyIcon,
          delta: totals.changeIn("won"),
          series: totals.weeks.map((entry) => entry.won),
          seriesLabels: weekLabels(totals.weeks),
          footer:
            !stats
              ? "Win rate unknown"
              : totals.winRate === null
              ? "No lead closed yet"
              : `${totals.winRate}% win rate — ${totals.won} won, ${totals.lost} lost`,
        },
        {
          label: "Pipeline",
          value: stats ? formatPriceHt(totals.pipelineHt) : "–",
          badge: `${figure(totals.engaged)} in tour or quote`,
          icon: CoinsIcon,
          footer: `Expected value across ${figure(totals.open)} open lead${totals.open === 1 ? "" : "s"}`,
        },
      ]}
    />
  )
}
