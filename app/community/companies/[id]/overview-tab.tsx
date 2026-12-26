import Link from "next/link"
import { memberPath } from "@/app/community/members/[id]/member-route"
import { MEMBER_STATUS_LABELS } from "@/app/community/members/member-status"
import { CopyId } from "@/components/details-dialog-parts"
import { creditsLeft, longDate } from "@/components/record/account"
import { AccountBand, CreditItems, NextBookingItem, ToPayItem } from "@/components/record/account-band"
import { currentPlan, waitingBookings } from "@/components/record/customer-now"
import { ComingUp } from "@/components/record/coming-up"
import { MoneyList, PlanList, RecentActivity } from "@/components/record/customer-sections"
import { PlanItem } from "@/components/record/plan-item"
import {
  Fact,
  Facts,
  Nothing,
  RecordRow,
  RecordRows,
  RecordSection,
  SeeAll,
} from "@/components/record/record-section"
import { businessToday, dayKey } from "@/lib/format"
import { primaryTimeZone } from "@/lib/locations"
import type { AddressDto, CompanyDetailsDto } from "@/lib/service/HsService"
import { companyPath } from "./company-route"

/** The company twin of the member overview, with its people in place of visits. */
export async function OverviewTab({ company }: Readonly<{ company: CompanyDetailsDto }>) {
  const { members, memberships, credits, bookings, invoices, charges } = company
  const [timeZone, current, waiting] = await Promise.all([
    primaryTimeZone(),
    currentPlan({ companyId: company.id }, memberships),
    waitingBookings({ companyId: company.id }),
  ])
  const today = businessToday(timeZone)

  return (
    <>
      <AccountBand>
        <PlanItem {...current} today={today} />
        <CreditItems credits={creditsLeft(credits.balances, memberships.items)} today={today} timeZone={timeZone} />
        <ToPayItem invoices={invoices} charges={charges} />
        <NextBookingItem booking={bookings.items[0]} waiting={waiting && waiting.total} today={today} timeZone={timeZone} />
      </AccountBand>
      <div className="flex flex-wrap gap-x-13 gap-y-9 px-4 pt-8 pb-11">
        <div className="min-w-0 flex-[3_1_26rem] space-y-9 max-md:basis-full">
          <People company={company} total={members.total} />
          <ComingUp
            confirmed={{ results: bookings.items, total: bookings.upcoming }}
            waiting={waiting}
            today={today}
            timeZone={timeZone}
            allHref={companyPath(company.id, "bookings")}
          />
          <RecentActivity credits={credits} today={today} timeZone={timeZone} />
        </div>
        <div className="min-w-0 flex-[2_1_19rem] space-y-9 max-md:basis-full">
          <MoneyList
            invoices={invoices}
            charges={charges}
            today={today}
            timeZone={timeZone}
            invoicesHref={companyPath(company.id, "invoices")}
            uninvoicedHref={`${companyPath(company.id, "charges")}&uninvoiced=true`}
          />
          <PlanList
            memberships={memberships.items}
            total={memberships.total}
            today={today}
            allHref={companyPath(company.id, "memberships")}
            companyId={company.id}
          />
          <About company={company} added={longDate(dayKey(company.createdAt, timeZone), today)} today={today} />
        </div>
      </div>
    </>
  )
}

/** Whoever handles money or questions first, then the newest of the rest. */
function People({ company, total }: Readonly<{ company: CompanyDetailsDto; total: number }>) {
  const people = company.members.items.toSorted(
    (a, b) =>
      Number(b.isBillingPerson || b.isContactPerson) - Number(a.isBillingPerson || a.isContactPerson),
  )
  return (
    <RecordSection
      title={total === 1 ? "1 person" : `${total} people`}
      aside={total > 0 && <SeeAll href={companyPath(company.id, "members")}>See all</SeeAll>}
    >
      {total > 0 && <p className="text-muted-foreground">{company.members.active} active</p>}
      {people.length === 0 ? (
        <Nothing>Nobody is attached to this company yet.</Nothing>
      ) : (
        <RecordRows>
          {people.map((member) => {
            const roles = [member.isBillingPerson && "Billing", member.isContactPerson && "Contact"].filter(Boolean)
            return (
              <RecordRow
                key={member.id}
                title={
                  <Link href={memberPath(member.id)} prefetch={false} className="hover:underline">
                    {member.fullName}
                  </Link>
                }
                detail={[member.email, member.phone].filter(Boolean).join(", ") || "No contact details"}
                aside={
                  <>
                    <span className="block">{MEMBER_STATUS_LABELS[member.status]}</span>
                    {roles.length > 0 && <span className="block text-muted-foreground">{roles.join(", ")}</span>}
                  </>
                }
              />
            )
          })}
        </RecordRows>
      )}
    </RecordSection>
  )
}

function addressLine(address?: AddressDto | null): string | null {
  if (!address) return null
  if (address.formattedAddress) return address.formattedAddress
  const parts = [
    address.street,
    [address.zip, address.city].filter(Boolean).join(" "),
    address.state,
    address.country,
  ].filter((part) => Boolean(part?.trim()))
  return parts.length > 0 ? parts.join(", ") : null
}

function About({
  company,
  added,
  today,
}: Readonly<{ company: CompanyDetailsDto; added: string; today: string }>) {
  const link = "text-primary hover:underline"
  return (
    <RecordSection title="About">
      <Facts>
        <Fact label="Email">
          {company.email ? (
            <a href={`mailto:${company.email}`} className={link}>
              {company.email}
            </a>
          ) : (
            "None"
          )}
        </Fact>
        <Fact label="Phone">
          {company.phone ? (
            <a href={`tel:${company.phone}`} className={link}>
              {company.phone}
            </a>
          ) : (
            "None"
          )}
        </Fact>
        {company.website && (
          <Fact label="Website">
            <a href={company.website} target="_blank" rel="noopener noreferrer" className={link}>
              {company.website}
            </a>
          </Fact>
        )}
        <Fact label="Invoices go to">{company.billingName || company.name}</Fact>
        <Fact label="Billing address">{addressLine(company.billingAddress) ?? "None"}</Fact>
        <Fact label="Tax ID">{company.taxId || "None"}</Fact>
        {company.registrationNumber && <Fact label="Registration">{company.registrationNumber}</Fact>}
        {company.startDate && <Fact label="Customer since">{longDate(company.startDate, today)}</Fact>}
        {company.tags?.length > 0 && <Fact label="Tags">{company.tags.join(", ")}</Fact>}
        <Fact label="Added">{added}</Fact>
        <Fact label="ID">
          <CopyId id={company.id} label="Company" />
        </Fact>
      </Facts>
      {company.description && (
        <>
          <h3 className="pt-4 font-bold">Description</h3>
          <p className="whitespace-pre-wrap wrap-anywhere">{company.description}</p>
        </>
      )}
    </RecordSection>
  )
}
