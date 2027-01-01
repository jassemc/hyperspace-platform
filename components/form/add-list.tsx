"use client"

import { type ReactNode, useRef, useState } from "react"
import { flushSync } from "react-dom"
import { Plus, X } from "lucide-react"
import { matches } from "@/components/setup/find"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { FindField, FormSection, focusRing, SHORT } from "./form-section"

export interface AddRow {
  id: string
  title: string
  detail?: string
  /** What it costs, on the right. */
  amount?: string
  /** Rows of one group stand together under its name. */
  group?: string
  /** A question about it, once it is chosen. */
  below?: ReactNode
}

/** The rows by group, those without one last. */
export function inGroups(rows: AddRow[]) {
  const names = [...new Set(rows.map(({ group }) => group))].toSorted((a, b) => Number(!a) - Number(!b))
  return names.map((name) => ({ name, rows: rows.filter(({ group }) => group === name) }))
}

function RowText({ row: { title, detail, amount } }: Readonly<{ row: AddRow }>) {
  return (
    <>
      <span className="min-w-0 flex-1">
        <span className="block font-bold wrap-anywhere">{title}</span>
        {detail && <span className="block text-sm text-muted-foreground">{detail}</span>}
      </span>
      {amount && <span className="shrink-0 font-extrabold tabular-nums">{amount}</span>}
    </>
  )
}

/** What was chosen, and under it the others to add. */
export function AddList({
  title,
  hint,
  message,
  failed,
  note,
  addTitle,
  addHint,
  findLabel,
  otherName = "Others",
  chosen,
  offered,
  more,
  onAdd,
  onRemove,
}: Readonly<{
  title: string
  hint?: ReactNode
  message?: string | null
  failed?: boolean
  /** Said under the chosen ones. */
  note?: ReactNode
  addTitle: string
  addHint?: ReactNode
  findLabel: string
  /** Names the rows without a group, when others have one. */
  otherName?: string
  chosen: AddRow[]
  offered: AddRow[]
  /** A button that offers more of them. */
  more?: { label: string; onShow: () => void } | null
  onAdd: (id: string) => void
  onRemove: (id: string) => void
}>) {
  const [typed, setTyped] = useState("")
  const section = useRef<HTMLDivElement>(null)
  const found = inGroups(offered.filter(({ title: name, group }) => matches(`${name} ${group ?? ""}`, typed)))
  const order = found.flatMap(({ rows }) => rows)

  /** The button that was used moves to the other list, so the one that takes its place gets the focus. */
  const change = (act: () => void, list: "chosen" | "offered", index: number) => {
    flushSync(act)
    const buttons = section.current?.querySelectorAll<HTMLElement>(`[data-list=${list}]`) ?? []
    const target = buttons[Math.min(index, buttons.length - 1)] ?? section.current?.querySelector<HTMLElement>("[data-list]")
    target?.focus()
  }

  return (
    <div ref={section} className="space-y-7">
      <FormSection title={title} hint={hint} failed={failed} message={message}>
        {chosen.length > 0 && (
          <ul className="-mx-2 mt-2">
            {chosen.map((row, at) => (
              <li key={row.id} className="border-b px-2 py-1.5">
                <div className="flex min-h-11 items-center gap-3">
                  <RowText row={row} />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    data-list="chosen"
                    aria-label={`Take off ${row.title}`}
                    onClick={() => change(() => onRemove(row.id), "chosen", at)}
                    className="size-11 shrink-0"
                  >
                    <X aria-hidden="true" />
                  </Button>
                </div>
                {row.below && <div className="pt-2.5 pb-3">{row.below}</div>}
              </li>
            ))}
          </ul>
        )}
        {note && <p className="mt-3 text-sm text-muted-foreground">{note}</p>}
      </FormSection>

      {(offered.length > 0 || more) && (
        <FormSection title={addTitle} hint={addHint}>
          {offered.length > SHORT && (
            <FindField
              label={findLabel}
              value={typed}
              onChange={setTyped}
              onEnter={() => {
                if (!order[0]) return
                setTyped("")
                onAdd(order[0].id)
              }}
            />
          )}
          {offered.length > 0 && order.length === 0 && <p role="status" className="mt-3 text-sm text-muted-foreground">Nothing matches your search.</p>}
          {found.map(({ name, rows }) => (
            <div key={name ?? ""} role="group" aria-label={name ?? otherName} className="-mx-2 mt-4">
              {(name || found.length > 1) && <p aria-hidden="true" className="px-2 text-sm text-muted-foreground">{name ?? otherName}</p>}
              {rows.map((row) => (
                <button
                  key={row.id}
                  type="button"
                  data-list="offered"
                  onClick={() => change(() => onAdd(row.id), "offered", order.indexOf(row))}
                  className={cn("flex min-h-14 w-full cursor-pointer items-center gap-3 border-b px-2 py-1.5 text-left transition-colors hover:bg-accent", focusRing)}
                >
                  <span className="sr-only">Add </span>
                  <RowText row={row} />
                  <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center text-primary">
                    <Plus className="size-5" />
                  </span>
                </button>
              ))}
            </div>
          ))}
          {more && (
            <Button type="button" variant="outline" size="touch" className="mt-4" onClick={() => change(more.onShow, "offered", 0)}>
              {more.label}
            </Button>
          )}
        </FormSection>
      )}
    </div>
  )
}
