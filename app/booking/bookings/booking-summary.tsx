"use client"

import type { ReactNode } from "react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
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
  /** Null on an edit, which cannot be priced before it is saved. */
  price: PriceCheck | null
  missing: string | null
  error: string | null
  submitLabel: string
  pending: boolean
  children?: ReactNode
}>) {
  const facts = [
    { label: "Room", value: room },
    { label: "Customer", value: customer },
    { label: "Time", value: when },
  ]
  const problem = error ?? (price?.state === "refused" ? price.message : null)

  return (
    <>
      <dl className="hidden space-y-3 lg:block">
        {facts.map(({ label, value }) => (
          <div key={label}>
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd className={cn("break-words", value ? "font-bold" : "text-muted-foreground")}>{value ?? "Not chosen yet"}</dd>
          </div>
        ))}
      </dl>

      {price && (
        <div aria-live="polite" className="lg:border-t lg:border-input/50 lg:pt-5">
          {price.state === "ready" && (
            <>
              <dl className="hidden space-y-1.5 text-sm lg:block">
                {price.summary.lines.map(({ label, amount }) => (
                  <div key={label} className="flex justify-between gap-4">
                    <dt>{label}</dt>
                    <dd className="text-right tabular-nums">{amount}</dd>
                  </div>
                ))}
              </dl>
              <div className="flex items-baseline justify-between gap-4 lg:mt-3">
                <span className="font-bold">To pay</span>
                <span className="text-2xl font-extrabold tabular-nums tracking-tight">{price.summary.total}</span>
              </div>
              {price.summary.note && <p className="text-sm text-muted-foreground">{price.summary.note}</p>}
            </>
          )}
          {price.state === "checking" && <p className="text-sm text-muted-foreground">Checking the room and the price…</p>}
          {price.state === "idle" && <p className="hidden text-sm text-muted-foreground lg:block">The price appears once all three are chosen.</p>}
        </div>
      )}

      {children}

      <div className="lg:mt-auto">
        {problem && (
          <p role="alert" className="mb-3 text-sm font-semibold text-destructive">
            {problem}
          </p>
        )}
        {missing && <p className="mb-2 text-sm text-muted-foreground">{missing}</p>}
        <Button type="submit" size="touch" className="w-full" disabled={pending || missing !== null}>
          {pending ? "Saving…" : submitLabel}
        </Button>
      </div>
    </>
  )
}
