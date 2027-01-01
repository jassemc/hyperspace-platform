import Link from "next/link"
import { companyPath } from "@/app/community/companies/[id]/company-route"
import { creditsLeft } from "@/components/record/account"
import { AccountBand, BandItem, CreditItems, NextBookingItem, ToPayItem } from "@/components/record/account-band"
import { currentPlan, waitingBookings } from "@/components/record/customer-now"
import { ComingUp } from "@/components/record/coming-up"
import { MoneyList, PlanList, RecentActivity } from "@/components/record/customer-sections"
import { PlanItem } from "@/components/record/plan-item"
import { Fact, Facts, RecordCards, RecordSection } from "@/components/record/record-section"
import { loadOrNull } from "@/lib/auth/load-or-null"
import { addressLine } from "@/lib/address"
import { businessToday } from "@/lib/format"
import { primaryTimeZone } from "@/lib/locations"
import { loadPage } from "@/lib/load-page"
import { pageResult } from "@/lib/search-params"
import { getListMemberships, getListVouchers } from "@/lib/service"
import type { MemberDetailsDto, MembershipDto, VoucherDto } from "@/lib/service/HsService"
import { PassList } from "@/app/community/passes/pass-list"
import { memberPath } from "./member-route"
import { VouchersSection } from "./vouchers-section"

const VOUCHERS_SHOWN = 5

/** Most of it comes with the member; an employer's plan, unanswered requests and vouchers do not. */
export async function OverviewTab({ member }: Readonly<{ member: MemberDetailsDto }>) {
  const { memberships, dayPasses, credits, bookings, invoices, charges, checkins } = member
  const [timeZone, current, waiting, vouchers] = await Promise.all([
    primaryTimeZone(),
    currentPlan({ memberId: member.id }, memberships),
    waitingBookings({ memberId: member.id }),
    loadPage<VoucherDto>("vouchers", getListVouchers({ memberId: member.id, limit: VOUCHERS_SHOWN, offset: 0 })),
  ])
  const viaEmployer = current.loaded && !current.plan && member.company
  const employerPlans = viaEmployer ? await employerActivePlans(viaEmployer.id) : null
  const today = businessToday(timeZone)

  // The band says it when there is nothing to pay, and names a single plan.
  const owes = invoices.open > 0 || charges.uninvoiced > 0
  const onInvoices = Boolean(member.billingName || member.taxId || member.billingAddress)
  const hasVouchers = vouchers.results?.length !== 0
  const holdsMore = memberships.items.filter(({ status }) => status !== "ended").length > 1

  return (
    <>
      <AccountBand pairs>
        {viaEmployer ? (
          <EmployerPlan company={viaEmployer} plans={employerPlans} />
        ) : (
          <PlanItem {...current} today={today} showRooms />
        )}
        <CreditItems credits={creditsLeft(credits.balances, [...memberships.items, ...dayPasses.items, ...(employerPlans?.results ?? [])])} today={today} timeZone={timeZone} />
        <ToPayItem invoices={invoices} charges={charges} />
        <NextBookingItem booking={bookings.items[0]} waiting={waiting && waiting.total} today={today} timeZone={timeZone} />
      </AccountBand>
      <div className="flex flex-wrap items-start gap-4 px-4 pt-6 pb-11">
        <RecordCards className="min-w-0 flex-[3_1_26rem] max-md:basis-full">
          <ComingUp
            confirmed={{ results: bookings.items, total: bookings.upcoming }}
            waiting={waiting}
            today={today}
            timeZone={timeZone}
            allHref={memberPath(member.id, "bookings")}
          />
          <RecentActivity checkins={checkins.items} credits={credits} today={today} timeZone={timeZone} />
        </RecordCards>
        {(member.notes || owes || holdsMore || dayPasses.total > 0 || hasVouchers || onInvoices) && (
          <RecordCards className="min-w-0 flex-[2_1_19rem] max-md:basis-full">
            {member.notes && (
              <RecordSection title="Notes">
                <p className="pb-3 whitespace-pre-wrap wrap-anywhere">{member.notes}</p>
              </RecordSection>
            )}
            {owes && (
              <MoneyList
                invoices={invoices}
                charges={charges}
                today={today}
                timeZone={timeZone}
                invoicesHref={memberPath(member.id, "invoices")}
                uninvoicedHref={`${memberPath(member.id, "charges")}&status=uninvoiced`}
              />
            )}
            {holdsMore && (
              <PlanList
                memberships={memberships.items}
                total={memberships.total}
                today={today}
                allHref={memberPath(member.id, "memberships")}
              />
            )}
            {dayPasses.total > 0 && <PassList passes={dayPasses} allHref={memberPath(member.id, "passes")} />}
            <VouchersSection vouchers={vouchers} name={member.fullName} />
            {onInvoices && (
              <RecordSection title="On invoices">
                <Facts>
                  <Fact label="Name">{member.billingName || member.fullName}</Fact>
                  <Fact label="Address">{addressLine(member.billingAddress) ?? "None"}</Fact>
                  <Fact label="Tax ID">{member.taxId || "None"}</Fact>
                </Facts>
              </RecordSection>
            )}
          </RecordCards>
        )}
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
