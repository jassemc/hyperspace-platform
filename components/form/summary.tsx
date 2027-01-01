"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"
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

/** The amounts behind a total. On a phone only the total stays in view, with `then`, what is paid later, and `paid`: how its money is recorded by the save. */
export function SummaryPrice({
  lines,
  totalLabel,
  total,
  ht,
  then,
  paid,
  note,
}: Readonly<{ lines: { label: string; amount: string }[]; totalLabel: string; total: string; /** The total without VAT, under it. */ ht?: string | null; then?: { label: string; amount: string } | null; paid?: string | null; note?: ReactNode }>) {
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
      {ht && <p className="text-right text-sm text-muted-foreground tabular-nums">{ht}</p>}
      {then && (
        <div className="mt-1 flex justify-between gap-4 text-sm">
          <span>{then.label}</span>
          <span className="shrink-0 tabular-nums">{then.amount}</span>
        </div>
      )}
      {paid && <p className="text-sm font-semibold">{paid}</p>}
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
  onRetry,
  missingTone = "quiet",
  error,
}: Readonly<{
  label: string
  pending: boolean
  pendingLabel?: string
  /** What still has to be answered; the button waits for it. */
  missing?: string | null
  /** Set when `missing` is a failure that may pass. */
  onRetry?: () => void
  /** Strong where it says what to change, not only what is still empty. */
  missingTone?: "quiet" | "strong"
  error: string | null
}>) {
  const block = useRef<HTMLDivElement>(null)
  // A refusal is about what was sent, so it goes once anything is changed.
  const [changed, setChanged] = useState(false)
  useEffect(() => {
    const form = block.current?.closest("form")
    if (!error || !form) return
    setChanged(false)
    const change = (event: Event) => {
      const target = event.target as Element
      const answered = event.type === "input" || target.closest("button, [role=option]")
      if (answered && !block.current?.contains(target)) setChanged(true)
    }
    form.addEventListener("input", change)
    form.addEventListener("click", change)
    return () => {
      form.removeEventListener("input", change)
      form.removeEventListener("click", change)
    }
  }, [error])

  return (
    <div ref={block} className="lg:mt-auto">
      {error && !changed && (
        <p role="alert" className="mb-3 text-sm font-semibold text-destructive">
          {error}
        </p>
      )}
      {missing && <p className={cn("mb-2 text-sm", missingTone === "strong" ? "font-medium text-foreground" : "text-muted-foreground")}>{missing}</p>}
      {missing && onRetry && (
        <Button type="button" variant="outline" size="touch" className="mb-2 w-full" onClick={onRetry}>
          Try again
        </Button>
      )}
      <Button type="submit" size="touch" className="w-full" disabled={pending || missing !== null}>
        {pending ? pendingLabel : label}
      </Button>
    </div>
  )
}
