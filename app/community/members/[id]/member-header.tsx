import { Building2, CalendarPlus, Clock } from "lucide-react"
import Link from "next/link"
import { companyPath } from "@/app/community/companies/[id]/company-route"
import { PersonHexagon } from "@/components/hexagon"
import { longDate, sentence, splitName } from "@/components/record/account"
import {
  ContactFacts,
  HeaderBadges,
  HeaderFact,
  headerHexagon,
  headerLink,
  HeaderTag,
  RecordHeader,
} from "@/components/record/record-header"
import { Badge } from "@/components/ui/badge"
import { businessToday, dayKey, formatTimeOfDay } from "@/lib/format"
import type { MemberDetailsDto } from "@/lib/service/HsService"
import { MEMBER_STATUS_LABELS, MEMBER_STATUS_TONES } from "../member-status"
import { MemberActions } from "./member-actions"

/** Who they are, how they stand and how to reach them, whichever tab is open. */
export function MemberHeader({ member, timeZone }: Readonly<{ member: MemberDetailsDto; timeZone: string }>) {
  const { email, phone, company, checkins, segment, tags } = member
  const [first, rest] = splitName(member.fullName)
  const today = businessToday(timeZone)
  const day = (at: string) => longDate(dayKey(at, timeZone), today)
  const { onSite } = checkins
  const lastVisit = checkins.items[0]
  const roles = [member.isBillingPerson && "billing", member.isContactPerson && "contact"].filter(Boolean).join(" and ")

  return (
    <RecordHeader
      visual={<PersonHexagon name={member.fullName} className={headerHexagon} />}
      title={first}
      light={rest}
      tags={
        <>
          <HeaderTag tone={MEMBER_STATUS_TONES[member.status]}>{MEMBER_STATUS_LABELS[member.status]}</HeaderTag>
          {onSite && <HeaderTag tone="good">Here now</HeaderTag>}
        </>
      }
      badges={
        (segment || tags.length > 0) && (
          <>
            {segment && <Badge variant="outline">{sentence(segment)}</Badge>}
            <HeaderBadges tags={tags} />
          </>
        )
      }
      actions={<MemberActions member={member} />}
    >
      <ContactFacts email={email} phone={phone} />
      {company && (
        <HeaderFact icon={Building2} label="Company">
          <Link href={companyPath(company.id)} prefetch={false} className={headerLink}>
            {company.name}
          </Link>
          {roles && <span className="text-muted-foreground">, {roles} person</span>}
        </HeaderFact>
      )}
      {onSite ? (
        <HeaderFact icon={Clock} label="Check-in">
          In the space since {dayKey(onSite.checkedInAt, timeZone) !== today && `${day(onSite.checkedInAt)}, `}
          {formatTimeOfDay(onSite.checkedInAt, timeZone)}
        </HeaderFact>
      ) : (
        lastVisit && (
          <HeaderFact icon={Clock} label="Check-in">
            Last visit {day(lastVisit.checkedInAt)}
          </HeaderFact>
        )
      )}
      <HeaderFact icon={CalendarPlus} label="Member record">
        Added {day(member.createdAt)}
      </HeaderFact>
    </RecordHeader>
  )
}
