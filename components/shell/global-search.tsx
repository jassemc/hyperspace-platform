"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { cn } from "@/lib/utils"
import { searchAction } from "./actions"
import { useOpenBooking } from "./open-booking"
import { MIN_TERM, type SearchGroup } from "./search"

const PAUSE_MS = 250
const hitClass =
  "block w-full rounded-md px-3 py-2 text-left hover:bg-accent focus-visible:bg-accent focus-visible:outline-2 focus-visible:outline-foreground"

export function GlobalSearch({ sky = false }: Readonly<{ sky?: boolean }>) {
  const [term, setTerm] = useState("")
  const [groups, setGroups] = useState<SearchGroup[] | "failed" | null>(null)
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const { openBooking, bookingDialog } = useOpenBooking()

  useEffect(() => {
    setGroups(null)
    if (term.trim().length < MIN_TERM) return
    // Only the newest term may answer: a slow reply to an older one is dropped.
    let stale = false
    const timer = setTimeout(() => {
      searchAction(term).then(
        (found) => !stale && setGroups(found),
        () => !stale && setGroups("failed"),
      )
    }, PAUSE_MS)
    return () => {
      stale = true
      clearTimeout(timer)
    }
  }, [term])

  const close = () => {
    setOpen(false)
    setTerm("")
  }

  /** Arrow keys walk from the field through the results. */
  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "Escape") {
      setOpen(false)
      input.current?.focus()
      return
    }
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return
    const stops = [input.current, ...(box.current?.querySelectorAll<HTMLElement>("[data-hit]") ?? [])]
    const next = stops[stops.indexOf(document.activeElement as HTMLElement) + (event.key === "ArrowDown" ? 1 : -1)]
    if (!next) return
    event.preventDefault()
    next.focus()
  }

  const shown = open && term.trim().length >= MIN_TERM
  const nothing = Array.isArray(groups) && groups.every((group) => group.hits?.length === 0)

  return (
    <>
      <div
        ref={box}
        role="search"
        className="relative min-w-0 flex-1"
        onKeyDown={onKeyDown}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false)
        }}
      >
        <input
          ref={input}
          type="search"
          aria-label="Find a member, company, booking or invoice"
          placeholder="Find a member, company, booking or invoice"
          autoComplete="off"
          value={term}
          onFocus={() => setOpen(true)}
          onChange={(event) => {
            setTerm(event.target.value)
            setOpen(true)
          }}
          className={cn(
            "h-11 w-full text-ellipsis rounded-lg border bg-background px-3.5 text-foreground placeholder:text-muted-foreground focus-visible:outline-3 focus-visible:outline-offset-2",
            sky ? "border-white focus-visible:outline-white" : "border-input focus-visible:outline-foreground",
          )}
        />
        {shown && (
          // tabIndex keeps focus inside when the panel itself is clicked.
          <div
            tabIndex={-1}
            className="absolute inset-x-0 top-full z-50 mt-2 max-h-[70dvh] overflow-y-auto rounded-lg border bg-popover p-2 text-popover-foreground shadow-lg outline-none"
          >
            <p role="status" className={cn("px-3 py-2", Array.isArray(groups) && !nothing && "sr-only")}>
              {groups === null
                ? "Searching..."
                : groups === "failed"
                  ? "Could not search. Try again."
                  : nothing
                    ? `Nothing found for "${term.trim()}".`
                    : "Results below"}
            </p>
            {Array.isArray(groups) &&
              groups
                .filter((group) => group.hits === null || group.hits.length > 0 || group.note)
                .map((group) => (
                  <section key={group.label} aria-label={group.label} className="pb-1">
                    <h2 className="px-3 pt-2 pb-1 text-sm font-semibold text-muted-foreground">{group.label}</h2>
                    {group.hits === null ? (
                      <p className="px-3 py-1 text-destructive">Could not search {group.label.toLowerCase()}.</p>
                    ) : (
                      group.hits.map((hit) => {
                        const text = (
                          <>
                            <span className="block font-bold">{hit.title}</span>
                            <span className="block text-sm text-muted-foreground">{hit.detail}</span>
                          </>
                        )
                        return hit.href ? (
                          <Link key={hit.id} data-hit href={hit.href} prefetch={false} onClick={close} className={hitClass}>
                            {text}
                          </Link>
                        ) : (
                          <button
                            key={hit.id}
                            data-hit
                            type="button"
                            className={hitClass}
                            onClick={() => {
                              close()
                              openBooking(hit.id)
                            }}
                          >
                            {text}
                          </button>
                        )
                      })
                    )}
                    {group.note && <p className="px-3 py-1 text-sm text-muted-foreground">{group.note}</p>}
                  </section>
                ))}
          </div>
        )}
      </div>
      {/* Outside the search box: its arrow keys would otherwise reach into the dialog. */}
      {bookingDialog}
    </>
  )
}
