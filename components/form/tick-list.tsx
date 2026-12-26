"use client"

import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

export interface TickOption {
  value: string
  label: string
  detail?: ReactNode
}

/** Any number of answers. Posts the ticked ones under `name`. */
export function TickList({
  label,
  hint,
  name,
  options,
  own = [],
  failed = false,
  empty,
  value,
  onChange,
}: Readonly<{
  label: string
  hint?: ReactNode
  name: string
  /** Null while they load. */
  options: TickOption[] | null
  /** What was ticked before. It stays on offer when the list no longer has it, so saving never drops it unseen. */
  own?: TickOption[]
  failed?: boolean
  /** Said when there is nothing to tick. */
  empty: string
  value: string[]
  onChange: (value: string[]) => void
}>) {
  const listed = options ?? []
  const all = [...listed, ...own.filter((option) => !listed.some((other) => other.value === option.value))]
  const message = failed
    ? `This list could not be loaded${own.length > 0 ? ", so only what was ticked before is shown" : ""}. Close the form and open it again.`
    : options === null
      ? "Loading…"
      : all.length === 0
        ? empty
        : null

  return (
    <fieldset className="min-w-0">
      <legend className="text-lg font-bold">{label}</legend>
      {hint && <p className="mt-1 text-sm text-muted-foreground">{hint}</p>}
      {message && <p className={cn("mt-2 text-sm", failed ? "font-semibold text-destructive" : "text-muted-foreground")}>{message}</p>}
      {all.length > 0 && (
        <div className="mt-2 grid gap-x-6 sm:grid-cols-2">
          {all.map((option) => (
            <label key={option.value} className="flex min-h-11 cursor-pointer items-center gap-3 border-b py-1.5 has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50">
              <input
                type="checkbox"
                name={name}
                value={option.value}
                checked={value.includes(option.value)}
                onChange={() =>
                  onChange(value.includes(option.value) ? value.filter((other) => other !== option.value) : [...value, option.value])
                }
                className="size-5 shrink-0 accent-primary outline-none"
              />
              <span className="min-w-0">
                <span className="block break-words">{option.label}</span>
                {option.detail && <span className="block text-sm text-muted-foreground">{option.detail}</span>}
              </span>
            </label>
          ))}
        </div>
      )}
    </fieldset>
  )
}
