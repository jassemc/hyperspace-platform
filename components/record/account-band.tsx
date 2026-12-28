import type { ReactNode } from "react"
import { CreditBar, CreditHexagon, CreditHexagons } from "@/components/hexagon"
import type { BookingDto, MemberChargesSummaryDto, MemberInvoicesSummaryDto } from "@/lib/service/HsService"
import { cn } from "@/lib/utils"
import { longDate, MAX_HEXAGONS, sentence, whenParts, type CreditsLeft } from "./account"

/** The figures a customer asks about, on a blue card like the head of a details panel. */
export function AccountBand({
  pairs = false,
  children,
}: Readonly<{
  /** Two figures a line on a phone, instead of one. */
  pairs?: boolean
  children: ReactNode
}>) {
  return (
    <section
      aria-label="At a glance"
      className={cn(
        "mx-4 grid gap-x-8 gap-y-7 rounded-xl bg-primary p-5 text-primary-foreground sm:grid-cols-[repeat(auto-fit,minmax(10rem,1fr))] [&_a]:underline [&_a]:underline-offset-3 [&_a]:focus-visible:outline-2 [&_a]:focus-visible:outline-white",
        pairs && "max-sm:grid-cols-2 sm:max-xl:grid-cols-2 max-sm:gap-x-5 max-sm:gap-y-5 max-sm:[&_h2+p]:text-[1.375rem]",
      )}
    >
      {children}
    </section>
  )
}

export function BandItem({
  label,
  value,
  light,
  children,
}: Readonly<{ label: string; value: ReactNode; light?: ReactNode; children?: ReactNode }>) {
  return (
    <div className="min-w-0">
      <h2 className="font-semibold">{label}</h2>
      <p className="text-[1.75rem] leading-tight font-extrabold tracking-tight wrap-anywhere">
        {value}
        {light && <span className="font-extralight"> {light}</span>}
      </p>
      {children && <div className="pt-1">{children}</div>}
    </div>
  )
}

/** One item a kind of credit; a plain sentence when there is none. */
export function CreditItems({
  credits,
  today,
  timeZone,
}: Readonly<{ credits: CreditsLeft[]; today: string; timeZone: string }>) {
  if (credits.length === 0) {
    return (
      <BandItem label="Credits" value="None">
        No plan here includes credits.
      </BandItem>
    )
  }
  return credits.map(({ type, left, of, nextExpiry }) => {
    const total = of ?? left
    const countable = Number.isInteger(left) && Number.isInteger(total) && total > 0 && total <= MAX_HEXAGONS
    return (
      <BandItem
        key={type}
        label={`${sentence(type)} credits`}
        value={
          <>
            {!countable && total > 0 && <CreditHexagon left={left} />}
            {left}
          </>
        }
        light={of === null ? "left" : `of ${of} left`}
      >
        {countable ? <CreditHexagons left={left} of={total} /> : of !== null && <CreditBar left={left} of={of} />}
        {left > 0 && nextExpiry && (
          <p>
            Next expiry {longDate(new Intl.DateTimeFormat("en-CA", { timeZone }).format(new Date(nextExpiry)), today)}
          </p>
        )}
      </BandItem>
    )
  })
}

export function ToPayItem({
  invoices,
  charges,
}: Readonly<{ invoices: MemberInvoicesSummaryDto; charges: MemberChargesSummaryDto }>) {
  const amount = new Intl.NumberFormat("en-US", { maximumFractionDigits: 3 }).format(invoices.outstandingTtc)
  return (
    <BandItem label="To pay" value={amount} light="TND">
      <p>
        {invoices.open === 0
          ? "No open invoices"
          : `${invoices.open} open ${invoices.open === 1 ? "invoice" : "invoices"}`}
        {invoices.overdue > 0 && `, ${invoices.overdue} overdue`}
        {charges.uninvoiced > 0 &&
          `, ${charges.uninvoiced} ${charges.uninvoiced === 1 ? "charge" : "charges"} to invoice`}
      </p>
    </BandItem>
  )
}

/** `waiting` counts the requests nobody has answered; null when that could not be loaded. */
export function NextBookingItem({
  booking,
  waiting,
  today,
  timeZone,
}: Readonly<{ booking?: BookingDto; waiting: number | null; today: string; timeZone: string }>) {
  const requests =
    waiting === null
      ? "Could not load the requests waiting for an answer."
      : waiting > 0
        ? `${waiting} ${waiting === 1 ? "request is" : "requests are"} waiting for an answer.`
        : null
  if (!booking) {
    return (
      <BandItem label="Next booking" value={requests ? "None confirmed" : "None"}>
        {requests ?? "Nothing is booked ahead."}
      </BandItem>
    )
  }
  // The API lists a booking until it ends, so the first one may have begun.
  const running = Date.parse(booking.startsAt) <= Date.now()
  const { time, day } = whenParts(running ? booking.endsAt : booking.startsAt, today, timeZone)
  return (
    <BandItem
      label={running ? "Booked now" : "Next booking"}
      value={running ? `Until ${time}` : time}
      light={running && day === "today" ? undefined : day}
    >
      <p>{booking.resource.name}</p>
      {requests && <p>{requests}</p>}
    </BandItem>
  )
}
