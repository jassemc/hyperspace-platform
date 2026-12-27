"use client"

import { useState, type ReactNode } from "react"
import { Plus, Search } from "lucide-react"
import { LOAD_FAILED } from "@/app/today/section"
import { ListHeader } from "@/components/list-page"
import { RowButton } from "@/components/row-link"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { matches } from "./find"

export interface SetupColumn<T> {
  head: string
  cell: (row: T) => ReactNode
  /** On the heading and on every cell, e.g. right-aligned figures. */
  className?: string
  /** Buttons, which need no heading. */
  actions?: boolean
}

export interface SetupGroup {
  id: string
  title: string
  detail?: string
  /** Said when the group has no rows. Without it an empty group is left out. */
  empty?: string
}

export interface SetupTab<T> {
  label: string
  test: (row: T) => boolean
}

/** A short list the owner looks after: all of it on one page, with one form for new and old. */
export function SetupList<T extends { id: string }>({
  title,
  about,
  canManage,
  addLabel,
  onAdd,
  rows,
  columns,
  searchLabel,
  searchText,
  tabs = [],
  groups,
  groupOf,
  emptyText,
  aside,
  selectedId,
}: Readonly<{
  title: string
  /** What the list is for, in one line. */
  about: string
  /** Only admins may change what is set up. */
  canManage: boolean
  addLabel: string
  onAdd: () => void
  /** Null when they could not be loaded, which must not read as none. */
  rows: T[] | null
  /** The first one names the row. */
  columns: SetupColumn<T>[]
  searchLabel: string
  searchText: (row: T) => string
  /** Shown when they split the list, the first one open. */
  tabs?: SetupTab<T>[]
  groups?: SetupGroup[]
  groupOf?: (row: T) => string
  emptyText: string
  aside?: ReactNode
  selectedId?: string | null
}>) {
  const [typed, setTyped] = useState("")
  const [tabLabel, setTabLabel] = useState(tabs[0]?.label)
  const all = rows ?? []
  const used = tabs.filter(({ test }) => all.some(test))
  // Archiving the last row of a tab takes the tab away with it.
  const tab = used.length > 1 ? (used.find(({ label }) => label === tabLabel) ?? used[0]) : null
  const shown = all.filter((row) => (!tab || tab.test(row)) && matches(searchText(row), typed))
  const searching = typed.trim() !== ""
  const sections = groups
    ? groups
        .map((group) => ({ group, rows: shown.filter((row) => groupOf?.(row) === group.id) }))
        .filter(({ group, rows: own }) => own.length > 0 || (group.empty && !searching))
    : [{ group: null, rows: shown }]

  return (
    <div className="w-full pt-6 pb-8">
      <ListHeader title={title}>
        {canManage && (
          <Button size="touch" onClick={onAdd}>
            <Plus />
            {addLabel}
          </Button>
        )}
      </ListHeader>
      <p className="max-w-prose px-4 pb-4 text-muted-foreground">
        {about}
        {!canManage && " Only an administrator can change it."}
      </p>

      <div className="flex flex-wrap items-center gap-3 px-4 pb-4">
        {tab && (
          <div role="group" aria-label="Show" className="flex flex-wrap gap-2">
            {used.map(({ label, test }) => (
              <Button
                key={label}
                variant="outline"
                size="touch"
                aria-pressed={label === tab.label}
                onClick={() => setTabLabel(label)}
                className="shadow-none aria-pressed:border-foreground aria-pressed:bg-foreground aria-pressed:text-background"
              >
                {label}
                <span className="font-normal tabular-nums">{all.filter(test).length}</span>
              </Button>
            ))}
          </div>
        )}
        <div className="relative w-full sm:max-w-80">
          <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            aria-label={searchLabel}
            placeholder={searchLabel}
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            className="h-11 pl-9 md:text-base"
          />
        </div>
        <p role="status" className="sr-only">
          {searching && `${shown.length} found`}
        </p>
      </div>

      <div className="lg:flex lg:items-start">
        <div className="@container mx-4 min-w-0 flex-1">
          {rows === null ? (
            <p className="border-t py-6 text-destructive">{LOAD_FAILED}</p>
          ) : sections.length === 0 || (!groups && shown.length === 0) ? (
            <p className="border-t py-10 text-center text-muted-foreground">
              {searching ? `Nothing here matches “${typed.trim()}”.` : emptyText}
            </p>
          ) : (
            <table role="table" className="w-full text-base @max-2xl:block">
              <thead role="rowgroup" className="@max-2xl:hidden">
                <tr role="row" className="border-b-2 border-foreground">
                  {columns.map(({ head, className, actions }) => (
                    <th key={head} role="columnheader" className={cn("h-10 px-2 text-left text-sm font-medium whitespace-nowrap first:pl-0 last:pr-0", className)}>
                      <span className={cn(actions && "sr-only")}>{head}</span>
                    </th>
                  ))}
                </tr>
              </thead>
              {sections.map(({ group, rows: own }) => (
                <tbody key={group?.id ?? "all"} role="rowgroup" className="@max-2xl:block">
                  {group && (
                    <tr role="row" className="border-b @max-2xl:block">
                      <th role="rowheader" colSpan={columns.length} className="pt-7 pb-2 text-left font-normal @max-2xl:block">
                        <span className="text-xl font-extrabold tracking-tight">{group.title}</span>
                        {group.detail && <span className="block text-muted-foreground">{group.detail}</span>}
                      </th>
                    </tr>
                  )}
                  {group?.empty && own.length === 0 && (
                    <tr role="row" className="border-b @max-2xl:block">
                      <td role="cell" colSpan={columns.length} className="py-3 text-muted-foreground @max-2xl:block">{group.empty}</td>
                    </tr>
                  )}
                  {own.map((row) => (
                    <tr
                      key={row.id}
                      role="row"
                      aria-current={row.id === selectedId || undefined}
                      className="border-b aria-[current]:bg-tint @max-2xl:block @max-2xl:py-3"
                    >
                      {columns.map(({ head, cell, className, actions }, index) => {
                        const content = cell(row)
                        return (
                          <td
                            key={head}
                            role="cell"
                            className={cn(
                              "px-2 py-3 align-top first:pl-0 last:pr-0",
                              className,
                              "@max-2xl:block @max-2xl:p-0 @max-2xl:text-left",
                              // Nothing to say is worth no line of its own on a phone.
                              !content && "@max-2xl:hidden"
                            )}
                          >
                            {index > 0 && content && !actions && <span className="text-muted-foreground @2xl:hidden">{head}: </span>}
                            {content}
                          </td>
                        )
                      })}
                    </tr>
                  ))}
                </tbody>
              ))}
            </table>
          )}
        </div>
        {aside}
      </div>
    </div>
  )
}

/** What names a row: for admins it opens the form, for everyone else it is only a name. */
export function SetupName({
  children,
  below,
  onEdit,
}: Readonly<{ children: ReactNode; below?: ReactNode; onEdit?: () => void }>) {
  return (
    <div className="flex flex-col items-start">
      {onEdit ? <RowButton onClick={onEdit} className="@max-2xl:min-h-11">{children}</RowButton> : <span className="font-bold">{children}</span>}
      {below && <span className="max-w-prose text-muted-foreground">{below}</span>}
    </div>
  )
}

/** The buttons at the end of a row, for admins only. */
export function rowActions<T>(
  canManage: boolean,
  actions: { label: string; onClick: (row: T) => void; danger?: boolean }[],
  nameOf: (row: T) => string,
  /** Leaves out the buttons of a row that can no longer change. */
  canChange: (row: T) => boolean = () => true
): SetupColumn<T>[] {
  if (!canManage) return []
  return [
    {
      head: "Actions",
      actions: true,
      className: "text-right whitespace-nowrap",
      cell: (row) =>
        canChange(row) &&
        actions.map(({ label, onClick, danger }) => (
          <Button
            key={label}
            variant="ghost"
            size="touch"
            aria-label={`${label} ${nameOf(row)}`}
            className={cn("-my-2.5 px-3 @max-2xl:my-0 @max-2xl:first:-ml-3", danger ? "text-destructive" : "text-primary")}
            onClick={() => onClick(row)}
          >
            {label}
          </Button>
        )),
    },
  ]
}
