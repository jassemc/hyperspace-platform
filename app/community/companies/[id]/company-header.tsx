import { Building2, CalendarPlus, Globe, Handshake } from "lucide-react"
import { IconHexagon } from "@/components/hexagon"
import { longDate, splitName } from "@/components/record/account"
import {
  ContactFacts,
  HeaderBadges,
  HeaderFact,
  headerHexagon,
  headerLink,
  HeaderTag,
  RecordHeader,
} from "@/components/record/record-header"
import { businessToday, dayKey } from "@/lib/format"
import type { CompanyDetailsDto } from "@/lib/service/HsService"
import { COMPANY_STATUS_LABELS, COMPANY_STATUS_TONES } from "../company-status"
import { CompanyActions } from "./company-actions"

/** The company twin of the member header. */
export function CompanyHeader({ company, timeZone }: Readonly<{ company: CompanyDetailsDto; timeZone: string }>) {
  const { name, status, tags, email, phone, website, startDate, createdAt } = company
  const [first, rest] = splitName(name)
  const today = businessToday(timeZone)

  return (
    <RecordHeader
      visual={<IconHexagon icon={Building2} className={headerHexagon} />}
      title={first}
      light={rest}
      tags={<HeaderTag tone={COMPANY_STATUS_TONES[status]}>{COMPANY_STATUS_LABELS[status]}</HeaderTag>}
      badges={tags.length > 0 && <HeaderBadges tags={tags} />}
      actions={<CompanyActions company={company} />}
    >
      <ContactFacts email={email} phone={phone} />
      {website && (
        <HeaderFact icon={Globe} label="Website">
          <a href={website} target="_blank" rel="noopener noreferrer" className={headerLink}>
            {website.replace(/^https?:\/\/(www\.)?|\/$/g, "")}
          </a>
        </HeaderFact>
      )}
      {startDate && (
        <HeaderFact icon={Handshake} label="Start">
          Customer since {longDate(startDate, today)}
        </HeaderFact>
      )}
      <HeaderFact icon={CalendarPlus} label="Company record">
        Added {longDate(dayKey(createdAt, timeZone), today)}
      </HeaderFact>
    </RecordHeader>
  )
}
