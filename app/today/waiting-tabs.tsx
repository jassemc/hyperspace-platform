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

const ALL = "all"

/** Everything that waits in one list, and a tab for each kind of it. Kinds with nothing in them are left out. */
export function WaitingTabs({ groups }: Readonly<{ groups: WaitingGroup[] }>) {
  const [chosen, setChosen] = useState(ALL)
  // The list refreshes by itself: the kind on show can become empty.
  const open = groups.find(({ id }) => id === chosen)
  const shown = open ? [open] : groups
  const cut = shown.filter(({ total, rows }) => total > rows.length)

  return (
    <>
      {groups.length > 1 && (
        <div role="group" aria-label="What to show" className="-mx-1 flex gap-1 overflow-x-auto pb-1 md:flex-wrap">
          <Tab
            label="All"
            count={groups.reduce((sum, { total }) => sum + total, 0)}
            selected={!open}
            onSelect={() => setChosen(ALL)}
          />
          {groups.map(({ id, label, total }) => (
            <Tab key={id} label={label} count={total} selected={open?.id === id} onSelect={() => setChosen(id)} />
          ))}
        </div>
      )}
      {groups.length === 1 && <p className="pb-1 text-sm text-muted-foreground">{groups[0].label}</p>}
      <ul className="@container">
        {shown.map(({ id, rows }) => (
          <Fragment key={id}>
            {rows.map(({ id: rowId, row }) => (
              <Fragment key={rowId}>{row}</Fragment>
            ))}
          </Fragment>
        ))}
      </ul>
      {cut.length > 0 && (
        <div className="flex flex-wrap gap-x-5">
          {cut.map(({ id, label, total, href }) => (
            <Link
              key={id}
              href={href}
              prefetch={false}
              className="inline-flex min-h-11 items-center text-sm font-semibold text-primary hover:underline"
            >
              {label}: see all {total}
            </Link>
          ))}
        </div>
      )}
    </>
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
