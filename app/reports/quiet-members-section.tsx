import Link from "next/link"
import { loadOrNull } from "@/lib/auth/load-or-null"
import { formatDayLabel } from "@/lib/format"
import { primaryTimeZone } from "@/lib/locations"
import { getAnalyticsQuietMembers } from "@/lib/service"
import type { QuietMembersDto } from "@/lib/service/HsService"
import { ReportCard } from "./report-card"

const QUIET_DAYS = 14

export async function QuietMembersSection() {
  const [quiet, timeZone] = await Promise.all([
    loadOrNull("quiet members", getAnalyticsQuietMembers({ days: QUIET_DAYS }) as Promise<QuietMembersDto>),
    primaryTimeZone(),
  ])
  const cut = quiet && quiet.total > quiet.rows.length ? ` Showing the ${quiet.rows.length} longest away.` : ""

  return (
    <ReportCard
      title={quiet ? `Quiet members (${quiet.total})` : "Quiet members"}
      subtitle={`Now. An active membership and no check-in for ${QUIET_DAYS} days or more. Days count from the last check-in, or from the start of the membership if that is later.${cut}`}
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
