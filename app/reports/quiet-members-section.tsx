import Link from "next/link"
import { formatDayLabel } from "@/lib/format"
import { primaryTimeZone } from "@/lib/locations"
import { quietMemberFigures } from "./figures"
import { QUIET_DAYS } from "./people"
import { ReportCard } from "./report-card"

export async function QuietMembersSection() {
  const [quiet, timeZone] = await Promise.all([quietMemberFigures(), primaryTimeZone()])
  const cut = quiet && quiet.total > quiet.rows.length ? ` Showing the ${quiet.rows.length} longest away.` : ""

  return (
    <ReportCard
      title={quiet ? `Quiet members (${quiet.total})` : "Quiet members"}
      subtitle={`No visit for ${QUIET_DAYS} days or more.${cut}`}
      now
      table={{
        headers: ["Person", "Plan", "Last check-in", "Days"],
        rows: quiet?.rows.map(({ memberId, memberName, planName, lastCheckinAt, daysSince }) => [
          <Link
            key="person"
            href={`/community/members/${memberId}`}
            prefetch={false}
            className="underline underline-offset-3"
          >
            {memberName}
          </Link>,
          planName,
          lastCheckinAt ? formatDayLabel(lastCheckinAt, timeZone) : "Never",
          String(daysSince),
        ]),
        emptyMessage: "No member is quiet right now.",
      }}
    />
  )
}
