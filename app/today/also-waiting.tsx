import type { ReactNode } from "react"
import Link from "next/link"
import { OPPORTUNITY_INTEREST_LABELS, OPPORTUNITY_STAGE_LABELS } from "@/app/community/opportunities/opportunity-meta"
import { WAITING_LIST } from "@/app/community/opportunities/opportunity-parts"
import { membershipPath } from "@/app/community/memberships/[id]/membership-route"
import { dueRenewal } from "@/app/community/memberships/membership-dates"
import { leftToPay } from "@/app/billing/invoices/left-to-pay"
import { Button } from "@/components/ui/button"
import { formatHt, formatPriceHt, formatRelativeTime, formatTtc } from "@/lib/format"
import type { InvoiceDto, MembershipDto, OpportunityDto, WaitingDto } from "@/lib/service/HsService"
import { Nothing, RecordSection } from "@/components/record/record-section"
import { LOAD_FAILED } from "./section"
import { loadDay, loadWaiting } from "./today-data"
import { rowAction, TodayRow } from "./today-row"
import { dayMonth, daysLate, endingSoon, quietFor, thenPlan } from "./waiting"
import { CreateInvoice, MarkContacted, RecordPayment, Renew } from "./waiting-actions"
import { WaitingTabs, type WaitingGroup } from "./waiting-tabs"

export async function AlsoWaiting() {
  const [{ date: today }, waiting] = await Promise.all([loadDay(), loadWaiting()])

  return (
    <RecordSection id="waiting" title="Also waiting for you">
      {waiting ? <Waiting waiting={waiting} today={today} /> : <p className="py-2 text-destructive">{LOAD_FAILED}</p>}
    </RecordSection>
  )
}

function Waiting({ waiting, today }: Readonly<{ waiting: WaitingDto; today: string }>) {
  const groups = waitingGroups(waiting, today, Date.now())
  return groups.length === 0 ? <Nothing>Nothing else is waiting.</Nothing> : <WaitingTabs groups={groups} />
}

/** What waits, kind by kind, without the kinds that have nothing. */
function waitingGroups(waiting: WaitingDto, today: string, now: number): WaitingGroup[] {
  const { newOpportunities, followUp, readyToInvoice, invoicesToIssue, overdueInvoices, toRenew, startingThisWeek, endingSoon: ending } = waiting

  return [
    {
      id: "new",
      label: "New opportunities",
      total: newOpportunities.total,
      href: "/community/opportunities?status=new",
      rows: newOpportunities.rows.map((lead) => ({
        id: lead.id,
        row: (
          <TodayRow
            name={lead.member.fullName}
            title={<RowLink href={`/community/opportunities?status=new&opportunity=${lead.id}`}>{lead.member.fullName}</RowLink>}
            detail={inShort(
              wants(lead),
              lead.onWaitingList && WAITING_LIST.toLowerCase(),
              formatRelativeTime(lead.createdAt),
              lead.booking?.status === "cancelled" && "booking cancelled",
            )}
            action={<MarkContacted id={lead.id} name={lead.member.fullName} />}
          />
        ),
      })),
    },
    {
      id: "follow-up",
      label: "Follow up",
      total: followUp.total,
      href: "/community/opportunities?status=contacted",
      rows: followUp.rows.map((lead) => ({
        id: lead.id,
        row: (
          <TodayRow
            name={lead.member.fullName}
            title={<RowLink href={`/community/opportunities?opportunity=${lead.id}`}>{lead.member.fullName}</RowLink>}
            detail={inShort(wants(lead), OPPORTUNITY_STAGE_LABELS[lead.stage].toLowerCase(), quietFor(lead.updatedAt, now))}
          />
        ),
      })),
    },
    {
      id: "to-invoice",
      label: "Ready to invoice",
      total: readyToInvoice.total,
      href: "/billing/charges?status=uninvoiced",
      rows: readyToInvoice.rows.map((customer) => ({
        id: customer.id,
        row: (
          <TodayRow
            name={customer.name}
            title={customer.name}
            detail={inShort(`${customer.count} ${customer.count === 1 ? "charge" : "charges"}`, formatHt(customer.totalHt))}
            action={<CreateInvoice customer={customer} />}
          />
        ),
      })),
    },
    {
      id: "to-issue",
      label: "Invoices to issue",
      total: invoicesToIssue.total,
      href: "/billing/invoices?status=draft",
      rows: invoicesToIssue.rows.map((invoice) => ({
        id: invoice.id,
        row: (
          <TodayRow
            name={invoiceCustomer(invoice)}
            title={<RowLink href={`/billing/invoices/${invoice.id}`}>{invoiceCustomer(invoice)}</RowLink>}
            detail={inShort("Draft invoice", formatTtc(invoice.totalTtc))}
            action={<Review href={`/billing/invoices/${invoice.id}`} label={`Review the draft invoice for ${invoiceCustomer(invoice)}`} />}
          />
        ),
      })),
    },
    {
      id: "overdue",
      label: "Overdue",
      total: overdueInvoices.total,
      href: "/billing/invoices?status=overdue",
      rows: overdueInvoices.rows.map((invoice) => {
        const customer = invoiceCustomer(invoice)
        const label = invoice.number ?? "this invoice"
        const outstanding = leftToPay(invoice)
        return {
          id: invoice.id,
          row: (
            <TodayRow
              name={customer}
              title={<RowLink href={`/billing/invoices/${invoice.id}`}>{customer}</RowLink>}
              detail={
                <>
                  {invoice.number ? `${invoice.number} · ` : ""}
                  {formatPriceHt(outstanding)} · <span className="font-semibold text-destructive">{daysLate(invoice.dueAt, today)}</span>
                </>
              }
              action={<RecordPayment invoice={{ id: invoice.id, label, outstanding }} customer={customer} />}
            />
          ),
        }
      }),
    },
    {
      id: "to-renew",
      label: "To renew",
      total: toRenew.total,
      href: "/community/memberships?renewalDue=true",
      rows: toRenew.rows.map((membership) => ({
        id: membership.id,
        row: (
          <TodayRow
            name={membershipCustomer(membership)}
            title={<RowLink href={membershipPath(membership.id)}>{membershipCustomer(membership)}</RowLink>}
            detail={inShort(membership.name, dueRenewal(membership, today), thenPlan(membership.plannedChange))}
            action={<Renew membership={membership} />}
          />
        ),
      })),
    },
    {
      id: "starting",
      label: "Starting this week",
      total: startingThisWeek.total,
      href: "/community/memberships?status=pending",
      rows: startingThisWeek.rows.map((membership) => ({
        id: membership.id,
        row: (
          <TodayRow
            name={membershipCustomer(membership)}
            title={<RowLink href={membershipPath(membership.id)}>{membershipCustomer(membership)}</RowLink>}
            detail={inShort(membership.name, `starts ${dayMonth(membership.startsAt)}`)}
            action={<Review href={membershipPath(membership.id)} label={`Review ${membership.name}`} />}
          />
        ),
      })),
    },
    {
      id: "ending",
      label: "Ending in 30 days",
      total: ending.total,
      href: "/community/memberships?status=active",
      rows: endingSoon(ending.rows).map(({ membership, leaving }) => ({
        id: membership.id,
        row: (
          <TodayRow
            name={membershipCustomer(membership)}
            title={membershipCustomer(membership)}
            detail={inShort(membership.name, `ends ${dayMonth(membership.endsAt ?? "")}`, leaving && "leaving")}
            action={leaving ? undefined : <Review href={membershipPath(membership.id)} label={`Review ${membership.name}`} />}
          />
        ),
      })),
    },
  ].filter(({ total }) => total > 0)
}

const inShort = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(" · ")

const wants = (lead: OpportunityDto) => lead.requestedPlan?.name ?? OPPORTUNITY_INTEREST_LABELS[lead.interest]

const invoiceCustomer = (invoice: InvoiceDto) => invoice.companyName ?? invoice.memberName ?? "Unnamed customer"

const membershipCustomer = (membership: MembershipDto) =>
  membership.company?.name || membership.member?.fullName || "Unnamed customer"

function RowLink({ href, children }: Readonly<{ href: string; children: ReactNode }>) {
  return (
    <Link href={href} prefetch={false} className="hover:underline">
      {children}
    </Link>
  )
}

function Review({ href, label }: Readonly<{ href: string; label: string }>) {
  return (
    <Button asChild {...rowAction}>
      <Link href={href} prefetch={false} aria-label={label}>
        Review
      </Link>
    </Button>
  )
}
