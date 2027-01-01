import type { ReactNode } from "react"
import Link from "next/link"
import { Check } from "lucide-react"
import { OPPORTUNITY_INTEREST_LABELS, OPPORTUNITY_STAGE_LABELS } from "@/app/community/opportunities/opportunity-meta"
import { WAITING_LIST } from "@/app/community/opportunities/opportunity-parts"
import { holdLapsed } from "@/app/booking/bookings/booking-status"
import { membershipPath } from "@/app/community/memberships/[id]/membership-route"
import { dueRenewal } from "@/app/community/memberships/membership-dates"
import { leftToPay } from "@/app/billing/invoices/left-to-pay"
import { IconHexagon } from "@/components/hexagon"
import { Button } from "@/components/ui/button"
import { formatExactTtc, formatPriceHt, formatRelativeTime, formatTtc } from "@/lib/format"
import type { BookingDto, InvoiceDto, MembershipDto, OpportunityDto, WaitingDto } from "@/lib/service/HsService"
import { Nothing, RecordSection } from "@/components/record/record-section"
import { AnswerRequest, BookingAnswers, RequestName } from "./answer-booking"
import { orderRequests, requestCustomer, requestWhen } from "./board"
import { LOAD_FAILED } from "./section"
import { loadDay, loadRequests, loadWaiting } from "./today-data"
import { rowAction, TodayRow } from "./today-row"
import { dayMonth, daysLate, endingSoon, quietFor, thenPlan } from "./waiting"
import { CreateInvoice, MarkContacted, RecordPayment, Renew } from "./waiting-actions"
import { WaitingTabs, type WaitingGroup } from "./waiting-tabs"

export async function AlsoWaiting() {
  const [{ date: today, timeZone }, waiting, requests] = await Promise.all([loadDay(), loadWaiting(), loadRequests()])

  return (
    <RecordSection id="waiting" title="Also waiting for you">
      <BookingAnswers requests={requests} timeZone={timeZone}>
        {!requests && <p className="py-2 text-destructive">Could not load the booking requests. Reload to try again.</p>}
        {waiting ? (
          <Waiting waiting={waiting} requests={requests} today={today} timeZone={timeZone} />
        ) : (
          <p className="py-2 text-destructive">{LOAD_FAILED}</p>
        )}
      </BookingAnswers>
    </RecordSection>
  )
}

function Waiting({
  waiting,
  requests,
  today,
  timeZone,
}: Readonly<{ waiting: WaitingDto; requests: BookingDto[] | null; today: string; timeZone: string }>) {
  const now = Date.now()
  const groups = [...(requests ? [bookingGroup(requests, today, timeZone, now)] : []), ...waitingGroups(waiting, today, now)]
    .filter(({ total }) => total > 0)
    .map((group) => ({ ...group, rows: group.rows.slice(0, LISTED) }))
  if (groups.length > 0) return <WaitingTabs groups={groups} />

  return (
    <div className="flex flex-col items-center gap-1 py-4 text-center">
      <IconHexagon icon={Check} className="h-14 w-12.5 text-primary" />
      <Nothing>Nothing else is waiting for you.</Nothing>
    </div>
  )
}

/** The most a list shows. The others are behind "See more". */
const LISTED = 5

/** The requests somebody has to confirm or decline, the soonest first. */
function bookingGroup(requests: BookingDto[], today: string, timeZone: string, now: number): WaitingGroup {
  return {
    id: "bookings",
    label: "Bookings",
    total: requests.length,
    href: "/booking/bookings?status=pending",
    rows: orderRequests(requests).map((booking) => {
      const problem =
        Date.parse(booking.startsAt) <= now ? "start time has passed" : holdLapsed(booking, new Date(now)) && "no longer holds the time"
      return {
        id: booking.id,
        row: (
          <TodayRow
            name={requestCustomer(booking)}
            title={<RequestName booking={booking} />}
            detail={
              <>
                {inShort(booking.resource.name, requestWhen(booking, today, timeZone))}
                {problem && <span className="font-semibold text-foreground"> · {problem}</span>}
              </>
            }
            action={<AnswerRequest booking={booking} />}
          />
        ),
      }
    }),
  }
}

/** What waits, kind by kind. */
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
            detail={inShort(`${customer.count} ${customer.count === 1 ? "charge" : "charges"}`, formatTtc(customer.totalTtc))}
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
            detail={inShort("Draft invoice", formatExactTtc(invoice.totalTtc))}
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
  ]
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
