import type { Metadata } from "next"
import { PAYMENT_METHODS } from "@/app/billing/invoices/payment-methods"
import { loadOrNull } from "@/lib/auth/load-or-null"
import { businessToday } from "@/lib/format"
import { primaryTimeZone } from "@/lib/locations"
import { asEnum, firstParam, pageQuery, resolveSearchParams, type ListPageProps } from "@/lib/search-params"
import { getListPayments } from "@/lib/service"
import type { PaymentPageDto } from "@/lib/service/HsService"
import { PaymentList } from "./payment-list"
import { PAYMENT_KINDS, paymentPeriodOf } from "./payment-values"

export const metadata: Metadata = { title: "Payments" }

export default async function PaymentsPage({ searchParams }: Readonly<ListPageProps>) {
  const params = await resolveSearchParams(searchParams)
  const { limit, offset, q } = pageQuery(params)
  const method = asEnum(firstParam(params.method), PAYMENT_METHODS.map(({ value }) => value))
  const kind = asEnum(firstParam(params.kind), PAYMENT_KINDS.map(({ value }) => value))
  // The API counts days in Tunis, wherever the reader is.
  const today = businessToday()
  const period = paymentPeriodOf(
    { month: firstParam(params.month), from: firstParam(params.from), to: firstParam(params.to) },
    today,
  )

  // The API lists the newest first, whatever is asked.
  const [payments, timeZone] = await Promise.all([
    loadOrNull<PaymentPageDto>("payments", getListPayments({ ...period, method, kind, q, limit, offset, sort: "DESC" })),
    primaryTimeZone(),
  ])

  return (
    <PaymentList
      payments={payments?.results ?? null}
      count={payments?.meta.totalItems}
      totals={payments?.totals}
      method={method}
      kind={kind}
      narrowed={Boolean(method || kind || q)}
      period={period}
      today={today}
      timeZone={timeZone}
    />
  )
}
