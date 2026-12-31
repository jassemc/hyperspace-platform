"use client"

import { PeriodButton } from "@/app/billing/expenses/period-button"
import { monthBefore, monthRange } from "@/app/billing/expenses/expense-values"
import { PAYMENT_METHODS } from "@/app/billing/invoices/payment-methods"
import { companyPath } from "@/app/community/companies/[id]/company-route"
import { memberPath } from "@/app/community/members/[id]/member-route"
import { lastDays, type DateRange } from "@/app/reports/report-range"
import { DataTable } from "@/components/data-table"
import { ListHeader } from "@/components/list-page"
import { RowLink } from "@/components/row-link"
import { NoValue, StackedLabel } from "@/components/stacked-label"
import { StatusTag } from "@/components/status-tag"
import { formatDateTime, formatSum } from "@/lib/format"
import type { PaymentKind, PaymentListItemDto, PaymentMethod, PaymentTotalsDto } from "@/lib/service/HsService"
import { PaymentRowMenu } from "./payment-row-menu"
import {
  PAYMENT_KINDS,
  paymentPeriodQuery,
  paymentPeriodText,
  recorderName,
  signedAmount,
  totalFigures,
} from "./payment-values"

export function PaymentList({
  payments,
  count,
  totals,
  method,
  kind,
  narrowed,
  period,
  today,
  timeZone,
}: Readonly<{
  /** Null when they could not be loaded, which must not read as none. */
  payments: PaymentListItemDto[] | null
  count?: number
  /** Of every payment that matches, on all pages. The API sends them to admins only. */
  totals?: PaymentTotalsDto
  method?: PaymentMethod
  kind?: PaymentKind
  /** A filter or a search leaves some of the days' payments out. */
  narrowed: boolean
  /** The days the list covers. */
  period: DateRange
  today: string
  timeZone: string
}>) {
  const dates = paymentPeriodText(period, today)
  const yesterday = lastDays(today, 2).from

  return (
    <div className="w-full pt-6 pb-8">
      <ListHeader title="Payments" />
      <DataTable
        data={payments}
        totalCount={count}
        serverSearch
        searchPlaceholder="Customer, document or reference"
        keepParams={["month", "from", "to"]}
        emptyText={`No payments recorded ${dates.when}.`}
        tools={
          <PeriodButton
            period={period}
            today={today}
            text={dates.name}
            toQuery={paymentPeriodQuery}
            shortcuts={[
              ["Today", { from: today, to: today }],
              ["Yesterday", { from: yesterday, to: yesterday }],
              ["Last 7 days", lastDays(today, 7)],
              ["This month", monthRange(undefined, today)],
              ["Last month", monthRange(monthBefore(today), today)],
            ]}
          />
        }
        filters={[
          { key: "method", label: "Paid by", value: method, options: PAYMENT_METHODS },
          { key: "kind", label: "Kind", value: kind, options: PAYMENT_KINDS },
        ]}
        footer={totals && <Totals totals={totals} when={dates.when} narrowed={narrowed} />}
        stacked
        framed
        columns={[
          {
            id: "paidAt",
            header: "Paid",
            meta: { className: "tabular-nums", stacked: "col-start-1 row-start-2 text-muted-foreground" },
            cell: ({ row }) => formatDateTime(row.original.paidAt, timeZone),
          },
          {
            id: "customer",
            header: "Customer",
            meta: { stacked: "col-start-1 row-start-1 min-w-0" },
            cell: ({ row }) => {
              const { id, kind, name } = row.original.customer
              return <RowLink href={kind === "company" ? companyPath(id) : memberPath(id)}>{name}</RowLink>
            },
          },
          {
            id: "invoice",
            header: "Document",
            meta: { stacked: "col-start-1 row-start-3 min-w-0" },
            cell: ({ row }) => {
              const { id, number } = row.original.invoice
              return (
                <RowLink href={`/billing/invoices/${id}`} className="font-normal">
                  {number ?? "Draft invoice"}
                </RowLink>
              )
            },
          },
          {
            id: "method",
            header: "Paid by",
            meta: { stacked: "col-start-2 row-start-3 justify-self-end text-muted-foreground" },
            cell: ({ row }) => PAYMENT_METHODS.find(({ value }) => value === row.original.method)?.label,
          },
          {
            id: "reference",
            header: "Reference",
            meta: { className: "whitespace-normal wrap-anywhere", stacked: "col-start-1 row-start-4 min-w-0 text-muted-foreground" },
            cell: ({ row }) => row.original.reference || <NoValue />,
          },
          {
            id: "amount",
            header: "Amount",
            meta: { className: "text-right tabular-nums", stacked: "col-start-2 row-start-1 justify-self-end font-bold" },
            cell: ({ row }) => (
              <span className="inline-flex flex-wrap items-center justify-end gap-2">
                {row.original.kind === "refund" && <StatusTag tone="waiting">Refund</StatusTag>}
                {formatSum(signedAmount(row.original))}
              </span>
            ),
          },
          {
            id: "recordedBy",
            header: "Recorded by",
            meta: { stacked: "col-start-2 row-start-4 justify-self-end text-muted-foreground" },
            cell: ({ row }) => {
              const name = recorderName(row.original.recordedBy)
              if (!name) return <span className="@max-2xl:hidden">—</span>
              return (
                <>
                  <StackedLabel>by</StackedLabel>
                  {name}
                </>
              )
            },
          },
          {
            id: "actions",
            header: () => <span className="sr-only">Actions</span>,
            meta: { className: "text-right", stacked: "col-start-2 row-start-2 justify-self-end" },
            cell: ({ row }) => row.original.editable && (
              // Not every row has one, so it adds nothing to the height of those that do.
              <div className="-my-3"><PaymentRowMenu payment={row.original} timeZone={timeZone} /></div>
            ),
          },
        ]}
      />
    </div>
  )
}

/** What the days come to, for the owner. Staff get none of it: the API sends them no totals. */
function Totals({ totals, when, narrowed }: Readonly<{ totals: PaymentTotalsDto; when: string; narrowed: boolean }>) {
  const { received, methods, refunded, withheld } = totalFigures(totals)
  return (
    <div className="border-t bg-muted/50 px-4 py-3">
      <p className="flex justify-between gap-4 font-bold">
        <span>
          Received {when}
          {narrowed && ", with these filters"}
        </span>
        <span className="shrink-0 tabular-nums">{formatSum(received)}</span>
      </p>
      {(methods.length > 0 || refunded !== null) && (
        <dl className="flex flex-wrap gap-x-6 gap-y-1 pt-1.5 text-sm">
          {methods.map(({ label, amount }) => (
            <Figure key={label} label={label} amount={amount} />
          ))}
          {refunded !== null && <Figure label="Refunded, already taken off" amount={refunded} />}
        </dl>
      )}
      {withheld !== null && (
        <dl className="pt-1.5 text-sm">
          <Figure label="Tax withheld, not counted as received" amount={withheld} />
        </dl>
      )}
    </div>
  )
}

function Figure({ label, amount }: Readonly<{ label: string; amount: number }>) {
  return (
    <div className="flex gap-2">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-semibold tabular-nums">{formatSum(amount)}</dd>
    </div>
  )
}
