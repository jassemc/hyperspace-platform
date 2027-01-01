"use client"

import type { ReactNode } from "react"
import { SaveBlock, SummaryFacts, SummaryPrice, SummarySection } from "@/components/form/summary"
import type { QuoteSummary } from "./booking-quote"

export type PriceCheck =
  | { state: "idle" }
  | { state: "checking" }
  | { state: "ready"; summary: QuoteSummary }
  | { state: "refused"; message: string }

/** What is about to be booked, what it costs, and the button that books it. */
export function BookingSummary({
  room,
  customer,
  when,
  price,
  missing,
  error,
  submitLabel,
  pending,
  children,
}: Readonly<{
  room: string | null
  customer: string | null
  when: ReactNode
  /** Null on an edit that does not make the booking free or paid. */
  price: PriceCheck | null
  missing: string | null
  error: string | null
  submitLabel: string
  pending: boolean
  children?: ReactNode
}>) {
  return (
    <>
      <SummaryFacts
        facts={[
          { label: "Room", value: room },
          { label: "Customer", value: customer },
          { label: "Time", value: when },
        ]}
      />
      {price && (
        <SummarySection>
          {price.state === "ready" && (
            <SummaryPrice lines={price.summary.lines} totalLabel="To pay" total={price.summary.total} ht={price.summary.ht} note={price.summary.note} />
          )}
          {price.state === "checking" && <p className="text-sm text-muted-foreground">Checking the room and the price…</p>}
          {price.state === "idle" && <p className="hidden text-sm text-muted-foreground lg:block">The price appears once all three are chosen.</p>}
        </SummarySection>
      )}
      {children}
      <SaveBlock
        label={submitLabel}
        pending={pending}
        missing={missing}
        error={error ?? (price?.state === "refused" ? price.message : null)}
      />
    </>
  )
}
