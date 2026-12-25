import Link from "next/link"
import { companyPath } from "@/app/community/companies/[id]/company-route"
import { CopyId } from "@/components/details-dialog-parts"
import { creditsLeft, longDate } from "@/components/record/account"
import { AccountBand, BandItem, CreditItems, NextBookingItem, ToPayItem } from "@/components/record/account-band"
import { currentPlan, waitingBookings } from "@/components/record/customer-now"
import { ComingUp } from "@/components/record/coming-up"
import { MoneyList, PlanList, RecentActivity } from "@/components/record/customer-sections"
import { PlanItem } from "@/components/record/plan-item"
import { Fact, Facts, RecordSection } from "@/components/record/record-section"
import { loadOrNull } from "@/lib/auth/load-or-null"
import { businessToday, dayKey, formatEnumLabel } from "@/lib/format"
import { primaryTimeZone } from "@/lib/locations"
import { pageResult } from "@/lib/search-params"
import { getListMemberships } from "@/lib/service"
import type { MemberDetailsDto, MembershipDto } from "@/lib/service/HsService"
import { memberPath } from "./member-route"

/** Most of it comes with the member; an employer's plan and unanswered requests do not. */
export async function OverviewTab({ member }: Readonly<{ member: MemberDetailsDto }>) {
  const { memberships, credits, bookings, invoices, charges, checkins } = member
  const [timeZone, current, waiting] = await Promise.all([
    primaryTimeZone(),
    currentPlan({ memberId: member.id }, memberships),
    waitingBookings({ memberId: member.id }),
  ])
  const viaEmployer = current.loaded && !current.plan && member.company
  const employerPlans = viaEmployer ? await employerActivePlans(viaEmployer.id) : null
  const today = businessToday(timeZone)

  return (
    <>
      <AccountBand>
        {viaEmployer ? (
          <EmployerPlan company={viaEmployer} plans={employerPlans} />
        ) : (
          <PlanItem {...current} today={today} />
        )}
        <CreditItems credits={creditsLeft(credits.balances, [...memberships.items, ...(employerPlans?.results ?? [])])} today={today} timeZone={timeZone} />
        <ToPayItem invoices={invoices} charges={charges} />
        <NextBookingItem booking={bookings.items[0]} waiting={waiting && waiting.total} today={today} timeZone={timeZone} />
      </AccountBand>
      <div className="flex flex-wrap gap-x-13 gap-y-9 px-4 pt-8 pb-11">
        <div className="min-w-0 flex-[3_1_26rem] space-y-9 max-md:basis-full">
          <ComingUp
            confirmed={{ results: bookings.items, total: bookings.upcoming }}
            waiting={waiting}
            today={today}
            timeZone={timeZone}
            allHref={memberPath(member.id, "bookings")}
          />
          <RecentActivity checkins={checkins.items} credits={credits} today={today} timeZone={timeZone} />
        </div>
        <div className="min-w-0 flex-[2_1_19rem] space-y-9 max-md:basis-full">
          <MoneyList
            invoices={invoices}
            charges={charges}
            today={today}
            timeZone={timeZone}
            invoicesHref={memberPath(member.id, "invoices")}
            uninvoicedHref={`${memberPath(member.id, "charges")}&uninvoiced=true`}
          />
          <PlanList
            memberships={memberships.items}
            total={memberships.total}
            today={today}
            allHref={memberPath(member.id, "memberships")}
          />
          <About member={member} memberSince={longDate(dayKey(member.createdAt, timeZone), today)} />
        </div>
      </div>
    </>
  )
}

/** Null when they could not be loaded. */
async function employerActivePlans(companyId: string) {
  const page = await loadOrNull(
    "employer memberships",
    getListMemberships({ limit: 1, offset: 0, sort: "DESC", status: "active", companyId }),
  )
  return page && pageResult<MembershipDto>(page)
}

function EmployerPlan({
  company,
  plans,
}: Readonly<{
  company: NonNullable<MemberDetailsDto["company"]>
  plans: { results: MembershipDto[]; total: number } | null
}>) {
  const link = <Link href={companyPath(company.id, "memberships")} prefetch={false}>{company.name}</Link>
  if (!plans) {
    return (
      <BandItem label="Plan" value="Unknown">
        Could not load the plan of {link}.
      </BandItem>
    )
  }
  const [plan] = plans.results
  return plan ? (
    <BandItem label="Plan" value={plan.name} light={plans.total > 1 ? `and ${plans.total - 1} more` : undefined}>
      Paid by {link}
    </BandItem>
  ) : (
    <BandItem label="Plan" value="None">
      {link} has no active plan either.
    </BandItem>
  )
}

function About({ member, memberSince }: Readonly<{ member: MemberDetailsDto; memberSince: string }>) {
  const roles = [member.isBillingPerson && "billing", member.isContactPerson && "contact"].filter(Boolean)
  return (
    <RecordSection title="About">
      <Facts>
        <Fact label="Email">
          {member.email ? (
            <a href={`mailto:${member.email}`} className="text-primary hover:underline">
              {member.email}
            </a>
          ) : (
            "None"
          )}
        </Fact>
        <Fact label="Phone">
          {member.phone ? (
            <a href={`tel:${member.phone}`} className="text-primary hover:underline">
              {member.phone}
            </a>
          ) : (
            "None"
          )}
        </Fact>
        {member.companyId && (
          <Fact label="Employer">
            {member.company ? (
              <Link href={companyPath(member.company.id)} prefetch={false} className="text-primary hover:underline">
                {member.company.name}
              </Link>
            ) : (
              "Unknown company"
            )}
            {roles.length > 0 && <span className="block">Their {roles.join(" and ")} person</span>}
          </Fact>
        )}
        {member.segment && (
          <Fact label="Segment">
            <span className="first-letter:uppercase inline-block">{formatEnumLabel(member.segment)}</span>
          </Fact>
        )}
        {member.tags.length > 0 && <Fact label="Tags">{member.tags.join(", ")}</Fact>}
        <Fact label="Added">{memberSince}</Fact>
        <Fact label="ID">
          <CopyId id={member.id} label="Member" />
        </Fact>
      </Facts>
      {member.notes && (
        <>
          <h3 className="pt-4 font-bold">Notes</h3>
          <p className="whitespace-pre-wrap wrap-anywhere">{member.notes}</p>
        </>
      )}
    </RecordSection>
  )
}
