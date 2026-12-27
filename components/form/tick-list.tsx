"use client"

import { useState, type ReactNode } from "react"
import { Search } from "lucide-react"
import { matches } from "@/components/setup/find"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

export interface TickOption {
  value: string
  label: string
  detail?: string
  /** What it costs, on the right. */
  amount?: string
  /** Options of one group stand together under its name. */
  group?: string
}

/** Up to this many are quicker to look through than to search. */
const SHORT = 8

/** The options by group, those without one last. What the search leaves out stays, so its tick is still posted. */
export function tickGroups(options: TickOption[], typed: string) {
  const names = [...new Set(options.map(({ group }) => group))].toSorted((a, b) => Number(a === undefined) - Number(b === undefined))
  return names.map((name) => ({
    name,
    options: options
      .filter(({ group }) => group === name)
      .map((option) => ({
        ...option,
        shown: matches([option.label, option.group, option.detail, option.amount].filter(Boolean).join(" "), typed),
      })),
  }))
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
  const [typed, setTyped] = useState("")
  const listed = options ?? []
  const all = [...listed, ...own.filter((option) => !listed.some((other) => other.value === option.value))]
  const ticked = all.filter((option) => value.includes(option.value)).length
  const groups = tickGroups(all, typed)
  const nothingFound = !groups.some((group) => group.options.some(({ shown }) => shown))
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
      {all.length > SHORT && (
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1">
          <div className="relative w-full sm:w-auto sm:flex-1">
            <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              aria-label={`Search in ${label}`}
              placeholder="Search"
              value={typed}
              onChange={(event) => setTyped(event.target.value)}
              // Enter would save the whole form.
              onKeyDown={(event) => event.key === "Enter" && event.preventDefault()}
              className="h-11 pl-9 md:text-base"
            />
          </div>
          {ticked > 0 && (
            <>
              <p className="flex-1 text-sm tabular-nums text-muted-foreground sm:flex-none">{ticked} ticked</p>
              <Button type="button" variant="ghost" size="touch" onClick={() => onChange([])}>
                Untick all
              </Button>
            </>
          )}
        </div>
      )}
      {all.length > 0 && nothingFound && <p className="mt-3 text-sm text-muted-foreground">Nothing matches your search.</p>}
      {groups.map((group) => (
        <div
          key={group.name ?? ""}
          role={group.name ? "group" : undefined}
          aria-label={group.name}
          className={cn(group.name ? "mt-5" : "mt-3", !group.options.some(({ shown }) => shown) && "hidden")}
        >
          {group.name && <p aria-hidden className="mb-2 text-sm font-semibold text-muted-foreground">{group.name}</p>}
          <div className="grid gap-2 sm:grid-cols-2">
            {group.options.map((option) => (
              <label
                key={option.value}
                className={cn(
                  "flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border px-3.5 py-2 transition-colors hover:bg-accent has-checked:border-primary has-checked:bg-secondary has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50",
                  !option.shown && "hidden"
                )}
              >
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
                <span className="min-w-0 flex-1">
                  <span className="block break-words">{option.label}</span>
                  {option.detail && <span className="block text-sm text-muted-foreground">{option.detail}</span>}
                </span>
                {option.amount && <span className="shrink-0 font-semibold tabular-nums">{option.amount}</span>}
              </label>
            ))}
          </div>
        </div>
      ))}
    </fieldset>
  )
}
