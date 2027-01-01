import Link from "next/link"
import { creditNoteWords, isCreditNote } from "@/app/billing/invoices/credit-note"
import { membershipPath } from "@/app/community/memberships/[id]/membership-route"
import { CreditAmount } from "@/components/credit-amount"
import type {
  MemberChargesSummaryDto,
  MemberCreditsSummaryDto,
  MemberInvoicesSummaryDto,
  CheckinDto,
  MembershipDto,
} from "@/lib/service/HsService"
import { dayKey, formatEnumLabel, formatPriceHt, formatTimeOfDay, formatTtc } from "@/lib/format"
import { creditReason, dueWords, sentence, shortDay, termLine } from "./account"
import { Nothing, RecordRow, RecordRows, RecordSection, SeeAll } from "./record-section"

const linkClass = "hover:underline"

/** When a visit ended, with the day when it was not the day it began. */
function leftWords({ checkedInAt, checkedOutAt }: CheckinDto, today: string, timeZone: string): string {
  if (!checkedOutAt) return "Still in the space"
  const time = formatTimeOfDay(checkedOutAt, timeZone)
  const sameDay = dayKey(checkedInAt, timeZone) === dayKey(checkedOutAt, timeZone)
  return sameDay ? `Left at ${time}` : `Left at ${time} on ${shortDay(checkedOutAt, today, timeZone)}`
}

const MAX_ENTRIES = 8

/** Visits and credit movements, newest first. What is booked ahead has its own list. */
export function RecentActivity({
  checkins = [],
  credits,
  today,
  timeZone,
}: Readonly<{
  /** Absent for a company: people check in, companies do not. */
  checkins?: CheckinDto[]
  credits: MemberCreditsSummaryDto
  today: string
  timeZone: string
}>) {
  const entries = [
    ...checkins.map((checkin) => ({
      id: checkin.id,
      at: checkin.checkedInAt,
      title: `Checked in at ${formatTimeOfDay(checkin.checkedInAt, timeZone)}`,
      detail: `${leftWords(checkin, today, timeZone)}${
        checkin.entitlementUsed ? `, ${formatEnumLabel(checkin.entitlementUsed)}` : ""
      }`,
      delta: null as number | null,
    })),
    ...credits.recent.map((row) => ({
      id: row.id,
      at: row.occurredAt,
      title: row.delta > 0 ? "Credits added" : "Credits used",
      detail: [sentence(row.creditType), creditReason(row.reason)].filter(Boolean).join(", "),
      delta: row.delta,
    })),
  ]
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
    .slice(0, MAX_ENTRIES)

  return (
    <RecordSection title="Recent activity">
      {entries.length === 0 ? (
        <Nothing>Nothing has happened yet.</Nothing>
      ) : (
        <RecordRows>
          {entries.map((entry) => (
            <RecordRow
              key={entry.id}
              date={shortDay(entry.at, today, timeZone)}
              title={entry.title}
              detail={entry.detail}
              aside={entry.delta !== null && <CreditAmount delta={entry.delta} />}
            />
          ))}
        </RecordRows>
      )}
    </RecordSection>
  )
}

export function PlanList({
  memberships,
  total,
  today,
  allHref,
  companyId,
}: Readonly<{ memberships: MembershipDto[]; total: number; today: string; allHref: string
  /** On a company's page: the list also has the memberships its people hold themselves. */
  companyId?: string }>) {
  const current = memberships.filter((membership) => membership.status !== "ended")
  return (
    <RecordSection title="Memberships" aside={total > 0 && <SeeAll href={allHref}>See all {total}</SeeAll>}>
      {current.length === 0 ? (
        <Nothing>No current membership.</Nothing>
      ) : (
        <RecordRows>
          {current.map((membership) => (
            <RecordRow
              key={membership.id}
              title={
                <Link href={membershipPath(membership.id)} prefetch={false} className={linkClass}>
                  {membership.name}
                </Link>
              }
              detail={`${termLine(membership, today)}${
                companyId && membership.companyId !== companyId && membership.member
                  ? `, held by ${membership.member.fullName}`
                  : ""
              }`}
            />
          ))}
        </RecordRows>
      )}
    </RecordSection>
  )
}

/** What is owed, then what still needs an invoice. */
export function MoneyList({
  invoices,
  charges,
  today,
  timeZone,
  invoicesHref,
  uninvoicedHref,
}: Readonly<{
  invoices: MemberInvoicesSummaryDto
  charges: MemberChargesSummaryDto
  today: string
  timeZone: string
  invoicesHref: string
  uninvoicedHref: string
}>) {
  return (
    <>
      <RecordSection
        title="Open invoices"
        aside={invoices.total > 0 && <SeeAll href={invoicesHref}>See all {invoices.total}</SeeAll>}
      >
        {invoices.items.length === 0 ? (
          <Nothing>Nothing to pay.</Nothing>
        ) : (
          <RecordRows>
            {invoices.items.map((invoice) => {
              const due = dueWords(invoice, today)
              const creditNote = isCreditNote(invoice)
              return (
              <RecordRow
                key={invoice.id}
                title={
                  <Link href={`/billing/invoices/${invoice.id}`} prefetch={false} className={linkClass}>
                    {invoice.number ?? "Draft invoice"}
                  </Link>
                }
                detail={
                  creditNote ? (
                    creditNoteWords(invoice)
                  ) : (
                    <>
                      <span className={due.late ? "font-semibold text-destructive" : undefined}>{due.words}</span>
                      {invoice.paid > 0 && `, ${formatPriceHt(invoice.paid)} paid`}
                    </>
                  )
                }
                aside={formatPriceHt(invoice.totalTtc)}
              />
              )
            })}
          </RecordRows>
        )}
      </RecordSection>
      {charges.uninvoiced > 0 && (
        <RecordSection
          title="Ready to invoice"
          aside={<SeeAll href={uninvoicedHref}>See all {charges.uninvoiced}</SeeAll>}
        >
          <RecordRows>
            {charges.items.slice(0, 3).map((charge) => (
              <RecordRow
                key={charge.id}
                title={charge.description}
                detail={`${sentence(charge.kind)}, ${shortDay(charge.createdAt, today, timeZone)}`}
                aside={formatTtc(charge.amountHt + charge.vat)}
              />
            ))}
          </RecordRows>
        </RecordSection>
      )}
    </>
  )
}
