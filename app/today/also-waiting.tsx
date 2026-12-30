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
import { LOAD_FAILED, SectionTitle } from "./section"
import { loadDay, loadWaiting } from "./today-data"
import { dayMonth, daysLate, endingSoon, quietFor, thenPlan } from "./waiting"
import { CreateInvoice, MarkContacted, RecordPayment, Renew } from "./waiting-actions"

export async function AlsoWaiting() {
  const [{ date: today }, waiting] = await Promise.all([loadDay(), loadWaiting()])

  return (
    <section id="waiting">
      <SectionTitle>Also waiting for you</SectionTitle>
      {waiting ? <Groups waiting={waiting} today={today} /> : <p className="pt-3 text-destructive">{LOAD_FAILED}</p>}
    </section>
  )
}

function Groups({ waiting, today }: Readonly<{ waiting: WaitingDto; today: string }>) {
  const { newOpportunities, followUp, readyToInvoice, invoicesToIssue, overdueInvoices, toRenew, startingThisWeek, endingSoon: ending } = waiting
  const clear = Object.values(waiting).every((group) => group.total === 0)
  const now = Date.now()

  return (
    <>
      {clear && <p className="pt-3">Nothing else is waiting. New opportunities, charges to invoice, late invoices and renewals appear here.</p>}
      <Group title="New opportunities" group={newOpportunities} href="/community/opportunities?status=new">
        {newOpportunities.rows.map((lead) => (
          <Row
            key={lead.id}
            title={<RowLink href={`/community/opportunities?status=new&opportunity=${lead.id}`}>{lead.member.fullName}</RowLink>}
            detail={`${wants(lead)}${lead.onWaitingList ? ` ${WAITING_LIST}.` : ""} Wrote ${formatRelativeTime(lead.createdAt)}.${lead.booking?.status === "cancelled" ? " The booking was cancelled." : ""}`}
            action={<MarkContacted id={lead.id} name={lead.member.fullName} />}
          />
        ))}
      </Group>
      <Group title="Follow up" group={followUp} href="/community/opportunities?status=contacted">
        {followUp.rows.map((lead) => (
          <Row
            key={lead.id}
            title={<RowLink href={`/community/opportunities?opportunity=${lead.id}`}>{lead.member.fullName}</RowLink>}
            detail={`${wants(lead)} ${OPPORTUNITY_STAGE_LABELS[lead.stage]}, ${quietFor(lead.updatedAt, now)}.`}
            action={null}
          />
        ))}
      </Group>
      <Group title="Ready to invoice" group={readyToInvoice} href="/billing/charges?status=uninvoiced">
        {readyToInvoice.rows.map((customer) => (
          <Row
            key={customer.id}
            title={customer.name}
            detail={`${customer.count} ${customer.count === 1 ? "charge" : "charges"}, ${formatHt(customer.totalHt)}`}
            action={<CreateInvoice customer={customer} />}
          />
        ))}
      </Group>
      <Group title="Invoices to issue" group={invoicesToIssue} href="/billing/invoices?status=draft">
        {invoicesToIssue.rows.map((invoice) => (
          <Row
            key={invoice.id}
            title={<RowLink href={`/billing/invoices/${invoice.id}`}>{invoiceCustomer(invoice)}</RowLink>}
            detail={`Automatic renewal, ${formatTtc(invoice.totalTtc)}`}
            action={<Review href={`/billing/invoices/${invoice.id}`} label={`Review the draft invoice for ${invoiceCustomer(invoice)}`} />}
          />
        ))}
      </Group>
      <Group title="Overdue invoices" group={overdueInvoices} href="/billing/invoices?status=overdue">
        {overdueInvoices.rows.map((invoice) => {
          const customer = invoiceCustomer(invoice)
          const label = invoice.number ?? "this invoice"
          const outstanding = leftToPay(invoice)
          return (
            <Row
              key={invoice.id}
              title={<RowLink href={`/billing/invoices/${invoice.id}`}>{customer}</RowLink>}
              detail={`${label}, ${formatPriceHt(outstanding)}, ${daysLate(invoice.dueAt, today)}`}
              action={<RecordPayment invoice={{ id: invoice.id, label, outstanding }} customer={customer} />}
            />
          )
        })}
      </Group>
      <Group title="Memberships to renew" group={toRenew} href="/community/memberships?renewalDue=true">
        {toRenew.rows.map((membership) => (
          <Row
            key={membership.id}
            title={<RowLink href={membershipPath(membership.id)}>{membershipCustomer(membership)}</RowLink>}
            detail={[`${membership.name}. ${dueRenewal(membership, today)}`, thenPlan(membership.plannedChange)].filter(Boolean).join(", ")}
            action={<Renew membership={membership} />}
          />
        ))}
      </Group>
      <Group title="Memberships starting this week" group={startingThisWeek} href="/community/memberships?status=pending">
        {startingThisWeek.rows.map((membership) => (
          <Row
            key={membership.id}
            title={<RowLink href={membershipPath(membership.id)}>{membershipCustomer(membership)}</RowLink>}
            detail={`${membership.name}, starts ${dayMonth(membership.startsAt)}`}
            action={<Review href={membershipPath(membership.id)} label={`Review ${membership.name}`} />}
          />
        ))}
      </Group>
      <Group title="Memberships ending in 30 days" group={ending} href="/community/memberships?status=active">
        {endingSoon(ending.rows).map(({ membership, leaving }) => (
          <Row
            key={membership.id}
            title={membershipCustomer(membership)}
            detail={`${membership.name}, ends ${dayMonth(membership.endsAt ?? "")}${leaving ? ". Leaving" : ""}`}
            action={leaving ? null : <Review href={membershipPath(membership.id)} label={`Review ${membership.name}`} />}
          />
        ))}
      </Group>
    </>
  )
}

const wants = (lead: OpportunityDto) => `Wants ${lead.requestedPlan?.name ?? OPPORTUNITY_INTEREST_LABELS[lead.interest]}.`

const invoiceCustomer = (invoice: InvoiceDto) => invoice.companyName ?? invoice.memberName ?? "Unnamed customer"

const membershipCustomer = (membership: MembershipDto) =>
  membership.company?.name || membership.member?.fullName || "Unnamed customer"

/** Nothing when the list is empty. */
function Group({
  title,
  group: { total, rows },
  href,
  children,
}: Readonly<{ title: string; group: { total: number; rows: unknown[] }; href: string; children: ReactNode }>) {
  if (total === 0) return null
  return (
    <div className="pt-4">
      <h3 className="text-[0.9375rem] font-semibold text-muted-foreground">
        {title} ({total})
      </h3>
      <ul>{children}</ul>
      {total > rows.length && (
        <Link href={href} prefetch={false} className="inline-flex min-h-11 items-center font-bold text-primary hover:underline">
          See all {total}
        </Link>
      )}
    </div>
  )
}

function RowLink({ href, children }: Readonly<{ href: string; children: ReactNode }>) {
  return (
    <Link href={href} prefetch={false} className="hover:underline">
      {children}
    </Link>
  )
}

function Review({ href, label }: Readonly<{ href: string; label: string }>) {
  return (
    <Button asChild variant="outline" size="touch" className="max-md:flex-1">
      <Link href={href} prefetch={false} aria-label={label}>
        Review
      </Link>
    </Button>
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
