"use client"

import type { ReactNode } from "react"
import { Search } from "lucide-react"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

/** Up to this many are quicker to look through than to search. */
export const SHORT = 8

export const focusRing = "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"

/** One list of the form: its name, a line about it, and what to say while there is nothing to choose. */
export function FormSection({
  title,
  hint,
  message,
  failed = false,
  children,
}: Readonly<{ title: string; hint?: ReactNode; message?: string | null; failed?: boolean; children?: ReactNode }>) {
  return (
    <section aria-label={title} className="min-w-0">
      <h3 className="text-lg font-bold">{title}</h3>
      {hint && <p className="mt-1 max-w-prose text-sm text-muted-foreground">{hint}</p>}
      {message && (
        <p role="status" className={cn("mt-3 text-sm", failed ? "font-semibold text-destructive" : "text-muted-foreground")}>
          {message}
        </p>
      )}
      {children}
    </section>
  )
}

/** Why a list has nothing to choose from, or null. */
export function listMessage({ failed, loading, empty, keeps }: { failed: boolean; loading: boolean; empty: string | false; keeps: boolean }) {
  if (failed) return `This list could not be loaded${keeps ? ", so only what was chosen before is shown" : ""}. Close the form and open it again.`
  if (loading) return "Loading…"
  return empty || null
}

/** Finds something in a list. Enter chooses the first one found, and never saves the form. */
export function FindField({
  label,
  value,
  onChange,
  onEnter,
}: Readonly<{ label: string; value: string; onChange: (value: string) => void; onEnter: () => void }>) {
  return (
    <div className="relative mt-3">
      <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        type="search"
        aria-label={label}
        placeholder={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== "Enter") return
          event.preventDefault()
          if (value.trim()) onEnter()
        }}
        className="h-11 rounded-lg pl-10 md:text-base"
      />
    </div>
  )
}
