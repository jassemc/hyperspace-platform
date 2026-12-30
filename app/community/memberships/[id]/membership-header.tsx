import type { ReactNode } from "react"
import { Ban, Building2, CalendarPlus, CircleUser, IdCard } from "lucide-react"
import Link from "next/link"
import { companyPath } from "@/app/community/companies/[id]/company-route"
import { memberPath } from "@/app/community/members/[id]/member-route"
import { IconHexagon } from "@/components/hexagon"
import { longDate } from "@/components/record/account"
import { HeaderFact, headerHexagon, headerLink, HeaderTag, RecordHeader } from "@/components/record/record-header"
import { businessToday, dayKey } from "@/lib/format"
import type { MembershipDto } from "@/lib/service/HsService"
import { MEMBERSHIP_STATUS_LABELS, MEMBERSHIP_STATUS_TONES } from "../membership-status"
import { MembershipActions } from "./membership-actions"

function CustomerLink({ href, children }: Readonly<{ href: string; children: ReactNode }>) {
  return (
    <Link href={href} prefetch={false} className={headerLink}>
      {children}
    </Link>
  )
}

/** Which plan it is, how it stands and whose it is. */
export function MembershipHeader({
  membership,
  timeZone,
}: Readonly<{ membership: MembershipDto; timeZone: string }>) {
  const { name, status, company, member, billTo, cancelledAt, createdAt } = membership
  const today = businessToday(timeZone)
  const billed = <span className="text-muted-foreground">, billed to the {billTo}</span>

  return (
    <RecordHeader
      visual={<IconHexagon icon={IdCard} className={headerHexagon} />}
      title={name}
      tags={<HeaderTag tone={MEMBERSHIP_STATUS_TONES[status]}>{MEMBERSHIP_STATUS_LABELS[status]}</HeaderTag>}
      actions={<MembershipActions membership={membership} />}
    >
      {/* A seat the company pays for one of its people names them both. */}
      {member && (
        <HeaderFact icon={CircleUser} label="Person">
          <CustomerLink href={memberPath(member.id)}>{member.fullName}</CustomerLink>
          {!company && billed}
        </HeaderFact>
      )}
      {company && (
        <HeaderFact icon={Building2} label="Company">
          <CustomerLink href={companyPath(company.id)}>{company.name}</CustomerLink>
          {billed}
        </HeaderFact>
      )}
      {cancelledAt && (
        <HeaderFact icon={Ban} label="Cancellation">
          Cancelled {longDate(cancelledAt, today)}
        </HeaderFact>
      )}
      <HeaderFact icon={CalendarPlus} label="Membership record">
        Added {longDate(dayKey(createdAt, timeZone), today)}
      </HeaderFact>
    </RecordHeader>
  )
}
