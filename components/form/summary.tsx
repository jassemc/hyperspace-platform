"use client"

import type { ReactNode } from "react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

/** What has been chosen so far. Hidden on a phone, where the form itself is in view. */
export function SummaryFacts({ facts }: Readonly<{ facts: { label: string; value: ReactNode; empty?: string }[] }>) {
  return (
    <dl className="hidden space-y-3 lg:block">
      {facts.map(({ label, value, empty = "Not chosen yet" }) => (
        <div key={label}>
          <dt className="text-sm text-muted-foreground">{label}</dt>
          <dd className={cn("break-words", value ? "font-bold" : "text-muted-foreground")}>{value || empty}</dd>
        </div>
      ))}
    </dl>
  )
}

/** The amounts behind a total. Only the total stays in view on a phone. */
export function SummaryPrice({
  lines,
  totalLabel,
  total,
  note,
}: Readonly<{ lines: { label: string; amount: string }[]; totalLabel: string; total: string; note?: ReactNode }>) {
  return (
    <>
      <dl className="hidden space-y-1.5 text-sm lg:block">
        {lines.map(({ label, amount }, index) => (
          <div key={`${label}-${index}`} className="flex justify-between gap-4">
            <dt className="min-w-0 break-words">{label}</dt>
            <dd className="shrink-0 text-right tabular-nums">{amount}</dd>
          </div>
        ))}
      </dl>
      <div className="flex items-baseline justify-between gap-4 lg:mt-3">
        <span className="font-bold">{totalLabel}</span>
        <span className="text-2xl font-extrabold tabular-nums tracking-tight">{total}</span>
      </div>
      {note && <p className="text-sm text-muted-foreground">{note}</p>}
    </>
  )
}

/** The line above the amounts. */
export function SummarySection({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <div aria-live="polite" className="lg:border-t lg:border-input/50 lg:pt-5">
      {children}
    </div>
  )
}

/** The button that saves, with what stands in its way. */
export function SaveBlock({
  label,
  pending,
  pendingLabel = "Saving…",
  missing = null,
  error,
}: Readonly<{
  label: string
  pending: boolean
  pendingLabel?: string
  /** What still has to be answered; the button waits for it. */
  missing?: string | null
  error: string | null
}>) {
  return (
    <div className="lg:mt-auto">
      {error && (
        <p role="alert" className="mb-3 text-sm font-semibold text-destructive">
          {error}
        </p>
      )}
      {missing && <p className="mb-2 text-sm text-muted-foreground">{missing}</p>}
      <Button type="submit" size="touch" className="w-full" disabled={pending || missing !== null}>
        {pending ? pendingLabel : label}
      </Button>
    </div>
  )
}
