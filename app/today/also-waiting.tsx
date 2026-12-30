import type { ReactNode } from "react"
import Link from "next/link"
import { OPPORTUNITY_INTEREST_LABELS } from "@/app/community/opportunities/opportunity-meta"
import { WAITING_LIST } from "@/app/community/opportunities/opportunity-parts"
import { membershipPath } from "@/app/community/memberships/[id]/membership-route"
import { dueRenewal } from "@/app/community/memberships/membership-dates"
import { leftToPay } from "@/app/billing/invoices/left-to-pay"
import { Button } from "@/components/ui/button"
import { allPages } from "@/lib/all-pages"
import { loadOrNull } from "@/lib/auth/load-or-null"
import { businessToday, formatHt, formatPriceHt, formatRelativeTime } from "@/lib/format"
import { primaryTimeZone } from "@/lib/locations"
import { pageResult } from "@/lib/search-params"
import { getListCharges, getListInvoices, getListMemberships, getListOpportunities } from "@/lib/service"
import type { ChargeDto, InvoiceDto, MembershipDto, OpportunityDto } from "@/lib/service/HsService"
import { LOAD_FAILED, SectionTitle } from "./section"
import { chargesByCustomer, dayMonth, daysLate, endingSoon, expiringBefore, toRenew } from "./waiting"
import { CreateInvoice, MarkContacted, RecordPayment, Renew } from "./waiting-actions"

const SHOWN = 5

export async function AlsoWaiting() {
  const timeZone = await primaryTimeZone()
  const [leadPage, charges, overduePage, renewals, memberships] = await Promise.all([
    loadOrNull(
      "new opportunities",
      // A lead whose booking waits for an answer is the request above, not a second entry.
      getListOpportunities({ limit: SHOWN, offset: 0, sort: "ASC", stage: "new", awaitingBooking: false }),
    ),
    loadOrNull(
      "uninvoiced charges",
      allPages<ChargeDto>((page) => getListCharges({ ...page, sort: "ASC", uninvoiced: true })),
    ),
    loadOrNull(
      "overdue invoices",
      getListInvoices({ limit: SHOWN, offset: 0, sort: "ASC", overdue: true }),
    ),
    loadOrNull(
      "renewals due",
      allPages<MembershipDto>((page) => getListMemberships({ ...page, sort: "ASC", renewalDue: true })),
    ),
    loadOrNull(
      "memberships ending soon",
      allPages<MembershipDto>((page) =>
        getListMemberships({
          ...page,
          sort: "ASC",
          status: "active",
          dayPass: false,
          expiringBefore: expiringBefore(timeZone),
        }),
      ),
    ),
  ])

  const leads = leadPage && pageResult<OpportunityDto>(leadPage)
  const customers = charges && chargesByCustomer(charges)
  const overdue = overduePage && pageResult<InvoiceDto>(overduePage)
  const today = businessToday(timeZone)
  const due = renewals && toRenew(renewals)
  const ending = memberships && endingSoon(memberships)
  const clear =
    leads?.total === 0 && customers?.length === 0 && overdue?.total === 0 && due?.length === 0 && ending?.length === 0

  return (
    <section id="waiting">
      <SectionTitle>Also waiting for you</SectionTitle>
      {clear && <p className="pt-3">Nothing else is waiting. New opportunities, charges to invoice, late invoices and renewals appear here.</p>}
      <Group title="New opportunities" total={leads?.total} href="/community/opportunities?status=new">
        {leads?.results.map((lead) => (
          <Row
            key={lead.id}
            title={
              <Link
                href={`/community/opportunities?status=new&opportunity=${lead.id}`}
                prefetch={false}
                className="hover:underline"
              >
                {lead.member.fullName}
              </Link>
            }
            detail={`Wants ${lead.requestedPlan?.name ?? OPPORTUNITY_INTEREST_LABELS[lead.interest]}.${lead.onWaitingList ? ` ${WAITING_LIST}.` : ""} Wrote ${formatRelativeTime(lead.createdAt)}.${lead.booking?.status === "cancelled" ? " The booking was cancelled." : ""}`}
            action={<MarkContacted id={lead.id} name={lead.member.fullName} />}
          />
        ))}
      </Group>
      <Group title="Ready to invoice" total={customers?.length} href="/billing/charges?status=uninvoiced">
        {customers?.slice(0, SHOWN).map((customer) => (
          <Row
            key={customer.id}
            title={customer.name}
            detail={`${customer.count} ${customer.count === 1 ? "charge" : "charges"}, ${formatHt(customer.totalHt)}`}
            action={<CreateInvoice customer={customer} />}
          />
        ))}
      </Group>
      <Group title="Overdue invoices" total={overdue?.total} href="/billing/invoices?status=overdue">
        {overdue?.results.map((invoice) => {
          const customer = invoice.companyName ?? invoice.memberName ?? "Unnamed customer"
          const label = invoice.number ?? "this invoice"
          const outstanding = leftToPay(invoice)
          return (
            <Row
              key={invoice.id}
              title={
                <Link href={`/billing/invoices/${invoice.id}`} prefetch={false} className="hover:underline">
                  {customer}
                </Link>
              }
              detail={`${label}, ${formatPriceHt(outstanding)}, ${daysLate(invoice.dueAt, today)}`}
              action={<RecordPayment invoice={{ id: invoice.id, label, outstanding }} customer={customer} />}
            />
          )
        })}
      </Group>
      <Group title="Memberships to renew" total={due?.length} href="/community/memberships?renewalDue=true">
        {due?.slice(0, SHOWN).map((membership) => (
          <Row
            key={membership.id}
            title={
              <Link href={membershipPath(membership.id)} prefetch={false} className="hover:underline">
                {membership.company?.name || membership.member?.fullName || "Unnamed customer"}
              </Link>
            }
            detail={`${membership.name}. ${dueRenewal(membership, today)}`}
            action={<Renew membership={membership} />}
          />
        ))}
      </Group>
      <Group title="Memberships ending in 30 days" total={ending?.length} href="/community/memberships?status=active">
        {ending?.slice(0, SHOWN).map(({ membership, leaving }) => (
          <Row
            key={membership.id}
            title={membership.company?.name || membership.member?.fullName || "Unnamed customer"}
            detail={`${membership.name}, ends ${dayMonth(membership.endsAt ?? "")}${leaving ? ". Leaving" : ""}`}
            action={leaving ? null : (
                <Button asChild variant="outline" size="touch" className="max-md:flex-1">
                  <Link href={membershipPath(membership.id)} prefetch={false} aria-label={`Review ${membership.name}`}>
                    Review
                  </Link>
                </Button>
              )}
          />
        ))}
      </Group>
    </section>
  )
}

/** Nothing when the list is empty; the failure when it could not be loaded. */
function Group({
  title,
  total,
  href,
  children,
}: Readonly<{ title: string; total: number | undefined; href: string; children: ReactNode }>) {
  if (total === 0) return null
  return (
    <div className="pt-4">
      <h3 className="text-[0.9375rem] font-semibold text-muted-foreground">{title}</h3>
      {total === undefined ? <p className="py-2 text-destructive">{LOAD_FAILED}</p> : <ul>{children}</ul>}
      {total !== undefined && total > SHOWN && (
        <Link href={href} prefetch={false} className="inline-flex min-h-11 items-center font-bold text-primary hover:underline">
          See all {total}
        </Link>
      )}
    </div>
  )
}

function Row({ title, detail, action }: Readonly<{ title: ReactNode; detail: string; action: ReactNode }>) {
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b py-2">
      <div className="min-w-0 flex-[1_1_15rem] max-md:basis-full">
        <div className="text-lg font-bold">{title}</div>
        <div className="text-muted-foreground">{detail}</div>
      </div>
      {action}
    </li>
  )
}
