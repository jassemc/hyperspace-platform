import Link from "next/link"
import { memberPath } from "@/app/community/members/[id]/member-route"
import { MEMBER_STATUS_LABELS, MEMBER_STATUS_TONES } from "@/app/community/members/member-status"
import { creditsLeft } from "@/components/record/account"
import { AccountBand, CreditItems, NextBookingItem, ToPayItem } from "@/components/record/account-band"
import { currentPlan, waitingBookings } from "@/components/record/customer-now"
import { ComingUp } from "@/components/record/coming-up"
import { MoneyList, PlanList, RecentActivity } from "@/components/record/customer-sections"
import { PlanItem } from "@/components/record/plan-item"
import {
  Fact,
  Facts,
  Nothing,
  RecordCards,
  RecordRow,
  RecordRows,
  RecordSection,
  SeeAll,
} from "@/components/record/record-section"
import { StatusTag } from "@/components/status-tag"
import { businessToday } from "@/lib/format"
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

  // The band says it when there is nothing to pay, and names a single plan.
  const owes = invoices.open > 0 || charges.uninvoiced > 0
  const holdsMore = memberships.items.filter(({ status }) => status !== "ended").length > 1

  return (
    <>
      <AccountBand pairs>
        <PlanItem {...current} today={today} showRooms />
        <CreditItems credits={creditsLeft(credits.balances, memberships.items)} today={today} timeZone={timeZone} />
        <ToPayItem invoices={invoices} charges={charges} />
        <NextBookingItem booking={bookings.items[0]} waiting={waiting && waiting.total} today={today} timeZone={timeZone} />
      </AccountBand>
      <div className="flex flex-wrap items-start gap-4 px-4 pt-6 pb-11">
        <RecordCards className="min-w-0 flex-[3_1_26rem] max-md:basis-full">
          <People company={company} total={members.total} />
          <ComingUp
            confirmed={{ results: bookings.items, total: bookings.upcoming }}
            waiting={waiting}
            today={today}
            timeZone={timeZone}
            allHref={companyPath(company.id, "bookings")}
          />
          <RecentActivity credits={credits} today={today} timeZone={timeZone} />
        </RecordCards>
        <RecordCards className="min-w-0 flex-[2_1_19rem] max-md:basis-full">
          {company.description && (
            <RecordSection title="Description">
              <p className="pb-3 whitespace-pre-wrap wrap-anywhere">{company.description}</p>
            </RecordSection>
          )}
          {owes && (
            <MoneyList
              invoices={invoices}
              charges={charges}
              today={today}
              timeZone={timeZone}
              invoicesHref={companyPath(company.id, "invoices")}
              uninvoicedHref={`${companyPath(company.id, "charges")}&status=uninvoiced`}
            />
          )}
          {holdsMore && (
            <PlanList
              memberships={memberships.items}
              total={memberships.total}
              today={today}
              allHref={companyPath(company.id, "memberships")}
              companyId={company.id}
            />
          )}
          <BillingDetails company={company} />
        </RecordCards>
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
        <Nothing>Nobody belongs to this company yet.</Nothing>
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
                    <StatusTag tone={MEMBER_STATUS_TONES[member.status]} className="px-2 text-xs">
                      {MEMBER_STATUS_LABELS[member.status]}
                    </StatusTag>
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

/** What an invoice to them says. */
function BillingDetails({ company }: Readonly<{ company: CompanyDetailsDto }>) {
  return (
    <RecordSection title="On invoices">
      <Facts>
        <Fact label="Name">{company.billingName || company.name}</Fact>
        <Fact label="Address">{addressLine(company.billingAddress) ?? "None"}</Fact>
        <Fact label="Tax ID">{company.taxId || "None"}</Fact>
        {company.registrationNumber && <Fact label="Registration">{company.registrationNumber}</Fact>}
      </Facts>
    </RecordSection>
  )
}
