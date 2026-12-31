import { formatDayLabel } from "@/lib/format"
import { SplitList } from "./bars"
import { membershipFigures } from "./figures"
import { percent } from "./figures-text"
import { ReportCard } from "./report-card"
import { monthYear } from "./report-range"

// The three cards of one answer, all as of today: none takes the period.

export async function ActiveByPlanSection() {
  const plans = (await membershipFigures())?.activeByPlan

  return (
    <ReportCard
      title="Active memberships by plan"
      now
      chart={
        plans && (
          <SplitList
            unit="count"
            rows={plans.map(({ planName, activeCount }, index) => ({
              // Two plans can share a name, and the answer holds no id.
              id: String(index),
              label: planName,
              value: activeCount,
            }))}
          />
        )
      }
      table={{
        headers: [],
        rows: plans?.map(({ planName }) => [planName]),
        emptyMessage: "No active memberships.",
      }}
    />
  )
}

export async function EndingSoonSection() {
  const ending = (await membershipFigures())?.expiring

  return (
    <ReportCard
      title="Ending in the next 30 days"
      now
      table={{
        headers: ["Customer", "Plan", "Ends"],
        rows: ending?.map(({ companyName, memberName, planName, endsAt }) => [
          companyName ?? memberName ?? "-",
          planName,
          formatDayLabel(endsAt, "UTC"),
        ]),
        emptyMessage: "None end in the next 30 days.",
      }}
    />
  )
}

export async function EndedByStartSection() {
  const cohorts = (await membershipFigures())?.churnByCohort

  return (
    <ReportCard
      title="How many memberships end"
      now
      table={{
        headers: ["Started in", "Started", "Ended since", "Share"],
        rows: cohorts?.map(({ cohort, started, ended, churnRate }) => [
          monthYear(cohort),
          String(started),
          String(ended),
          percent(churnRate),
        ]),
        emptyMessage: "No memberships yet.",
      }}
    />
  )
}
