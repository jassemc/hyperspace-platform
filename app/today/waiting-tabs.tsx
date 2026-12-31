"use client"

import { Fragment, useState, type ReactNode } from "react"
import Link from "next/link"
import { TabCount } from "@/components/detail-tabs"
import { focusRing } from "@/components/form/form-section"
import { cn } from "@/lib/utils"

export interface WaitingGroup {
  id: string
  /** On its tab. */
  label: string
  /** More than the rows when only the first ones are listed. */
  total: number
  href: string
  rows: { id: string; row: ReactNode }[]
}

/**
 * A tab for each kind of thing that waits, starting on the first one. Kinds with nothing in them are not passed.
 * All the lists lie on top of each other, so the card is as high as the longest one whichever is on show.
 */
export function WaitingTabs({ groups }: Readonly<{ groups: WaitingGroup[] }>) {
  const [chosen, setChosen] = useState(groups[0]?.id)
  // The list refreshes by itself: the kind on show goes away when its last row is done.
  const open = groups.find(({ id }) => id === chosen) ?? groups[0]
  if (!open) return null

  return (
    <>
      <div role="group" aria-label="What to show" className="-mx-1 flex gap-1 overflow-x-auto pb-1 md:flex-wrap">
        {groups.map(({ id, label, total }) => (
          <Tab key={id} label={label} count={total} selected={open.id === id} onSelect={() => setChosen(id)} />
        ))}
      </div>
      <div className="grid">
        {groups.map((group) => (
          <List key={group.id} group={group} shown={open.id === group.id} />
        ))}
      </div>
    </>
  )
}

function List({ group: { label, total, href, rows }, shown }: Readonly<{ group: WaitingGroup; shown: boolean }>) {
  return (
    <div className={cn("col-start-1 row-start-1 flex min-w-0 flex-col", !shown && "invisible")}>
      <ul className="@container">
        {rows.map(({ id, row }) => (
          <Fragment key={id}>{row}</Fragment>
        ))}
      </ul>
      {total > rows.length && (
        <Link
          href={href}
          prefetch={false}
          aria-label={`See more (${total}): ${label}`}
          className="mt-auto inline-flex min-h-11 items-center self-start text-sm font-semibold text-primary hover:underline"
        >
          See more ({total})
        </Link>
      )}
    </div>
  )
}

function Tab({
  label,
  count,
  selected,
  onSelect,
}: Readonly<{ label: string; count: number; selected: boolean; onSelect: () => void }>) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className={cn(
        "flex h-9 shrink-0 items-center rounded-lg px-3 text-sm max-md:h-11",
        selected ? "bg-secondary font-semibold" : "text-muted-foreground hover:text-foreground",
        focusRing,
      )}
    >
      {label}
      <TabCount value={count} active={selected} />
    </button>
  )
}
