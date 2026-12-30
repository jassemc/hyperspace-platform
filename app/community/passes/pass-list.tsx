import Link from "next/link"
import { RecordRow, RecordRows, RecordSection, SeeAll } from "@/components/record/record-section"
import { StatusTag } from "@/components/status-tag"
import { formatDate } from "@/lib/format"
import type { MemberDayPassesSummaryDto } from "@/lib/service/HsService"
import { membershipPath } from "../memberships/[id]/membership-route"
import { halfDaysUsed, PASS_PAYMENT } from "./pass-words"

/** The newest day passes on a person's page, apart from their memberships. */
export function PassList({ passes, name }: Readonly<{ passes: MemberDayPassesSummaryDto; name: string }>) {
  const { items, total } = passes
  return (
    <RecordSection
      title="Day passes"
      aside={total > items.length && <SeeAll href={`/community/passes?name=${encodeURIComponent(name)}`}>See all {total}</SeeAll>}
    >
        <RecordRows>
          {items.map(({ id, startsAt, dayPass }) => (
            <RecordRow
              key={id}
              title={
                <Link href={membershipPath(id)} prefetch={false} className="hover:underline">
                  {formatDate(startsAt)}
                </Link>
              }
              detail={dayPass && halfDaysUsed(dayPass)}
              aside={
                dayPass && (
                  <StatusTag tone={PASS_PAYMENT[dayPass.payment].tone} className="px-2 text-xs">
                    {PASS_PAYMENT[dayPass.payment].label}
                  </StatusTag>
                )
              }
            />
          ))}
        </RecordRows>
    </RecordSection>
  )
}
