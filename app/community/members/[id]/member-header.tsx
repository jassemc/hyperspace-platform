import type { ReactNode } from "react"
import { Building2, CalendarPlus, Clock, type LucideIcon, Mail, Phone } from "lucide-react"
import Link from "next/link"
import { companyPath } from "@/app/community/companies/[id]/company-route"
import { PersonHexagon } from "@/components/hexagon"
import { PageTitle } from "@/components/page-title"
import { longDate, sentence, splitName } from "@/components/record/account"
import { StatusTag } from "@/components/status-tag"
import { Badge } from "@/components/ui/badge"
import { businessToday, dayKey, formatTimeOfDay } from "@/lib/format"
import type { MemberDetailsDto } from "@/lib/service/HsService"
import { MEMBER_STATUS_LABELS, MEMBER_STATUS_TONES } from "../member-status"
import { MemberActions } from "./member-actions"

/** One fact beside its icon. The label is for screen readers and for the pointer. */
function HeaderFact({
  icon: Icon,
  label,
  children,
}: Readonly<{ icon: LucideIcon; label: string; children: ReactNode }>) {
  return (
    <li title={label} className="flex min-w-0 items-start gap-2">
      <Icon aria-hidden className="mt-1 size-4 shrink-0 text-muted-foreground" />
      <span className="min-w-0 wrap-anywhere">
        <span className="sr-only">{label}: </span>
        {children}
      </span>
    </li>
  )
}

const link = "text-primary underline-offset-3 hover:underline"
const smallTag = "px-2 text-xs"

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
    <header className="px-4 pt-2 pb-5">
      <div className="flex items-start gap-3 md:gap-5">
        <PersonHexagon name={member.fullName} className="h-14 w-12 text-lg md:h-20 md:w-17.5 md:text-2xl" />
        <div className="min-w-0 flex-1 self-center wrap-anywhere">
          {/* Inline, so that the status follows the last word of the name, also when the name wraps. */}
          <div className="max-md:[&_h1]:text-[1.625rem] [&_h1]:inline">
            <PageTitle light={rest}>{first}</PageTitle>{" "}
            <span className="ml-1 inline-flex flex-wrap items-center gap-1.5 align-middle md:ml-2">
              <StatusTag tone={MEMBER_STATUS_TONES[member.status]} className={smallTag}>
                {MEMBER_STATUS_LABELS[member.status]}
              </StatusTag>
              {onSite && (
                <StatusTag tone="good" className={smallTag}>
                  Here now
                </StatusTag>
              )}
            </span>
          </div>
          {(segment || tags.length > 0) && (
            <div className="flex flex-wrap gap-1.5 pt-2.5">
              {segment && <Badge variant="outline">{sentence(segment)}</Badge>}
              {tags.map((tag) => (
                <Badge key={tag} variant="secondary" className="border-0">
                  {tag}
                </Badge>
              ))}
            </div>
          )}
        </div>
        <MemberActions member={member} />
      </div>

      {/* Under the name on a wide screen: as far in as the hexagon and its gap. */}
      <ul className="flex flex-col gap-x-6 gap-y-2 pt-4 md:flex-row md:flex-wrap md:pt-3 md:pl-22.5">
        {email && (
          <HeaderFact icon={Mail} label="Email">
            <a href={`mailto:${email}`} className={link}>
              {email}
            </a>
          </HeaderFact>
        )}
        {phone && (
          <HeaderFact icon={Phone} label="Phone">
            <a href={`tel:${phone.replace(/\s+/g, "")}`} className={link}>
              {phone}
            </a>
          </HeaderFact>
        )}
        {company && (
          <HeaderFact icon={Building2} label="Company">
            <Link href={companyPath(company.id)} prefetch={false} className={link}>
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
      </ul>
    </header>
  )
}
