"use client"

import { useState, type ReactNode } from "react"
import { Plus } from "lucide-react"
import { LOAD_FAILED } from "@/app/today/section"
import { ListHeader } from "@/components/list-page"
import { SearchBox } from "@/components/list-search"
import { RowButton } from "@/components/row-link"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { groupCounts, matches } from "./find"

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

/** The rows of no group, which have an empty id. */
const NO_GROUP = "none"

function Pills({
  label,
  options,
  value,
  onChange,
}: Readonly<{
  label: string
  options: { value: string; label: string; count: number }[]
  value: string
  onChange: (value: string) => void
}>) {
  return (
    <div role="group" aria-label={label} className="flex max-w-full gap-2 overflow-x-auto sm:flex-wrap">
      {options.map((option) => (
        <Button
          key={option.value}
          variant="outline"
          size="touch"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className="shrink-0 shadow-none aria-pressed:border-foreground aria-pressed:bg-foreground aria-pressed:text-background"
        >
          {option.label}
          <span className="font-normal tabular-nums">{option.count}</span>
        </Button>
      ))}
    </div>
  )
}

/** A short list the owner looks after: all of it on one page, with one form for new and old. */
export function SetupList<T extends { id: string }>({
  title,
  about,
  cardsClassName,
  canManage,
  addLabel,
  onAdd,
  rows,
  columns = [],
  card,
  pinned,
  searchLabel,
  searchText,
  tabs = [],
  groups,
  groupOf,
  groupFilterLabel,
  emptyText,
}: Readonly<{
  title: string
  /** What the list is for, in one line. A list of cards can do without. */
  about?: string
  /** The columns of the cards; one under the other without it. */
  cardsClassName?: string
  /** Only admins may change what is set up. */
  canManage: boolean
  addLabel: string
  onAdd: () => void
  /** Null when they could not be loaded, which must not read as none. */
  rows: T[] | null
  /** The first one names the row. Left out by a list that draws cards. */
  columns?: SetupColumn<T>[]
  /** Draws each row as a card instead, with the search beside the title. */
  card?: (row: T) => ReactNode
  /** What goes on top of the rows shown, e.g. an open card that is not among them. */
  pinned?: (shown: T[]) => ReactNode
  searchLabel: string
  searchText: (row: T) => string
  /** Shown when they split the list, the first one open. */
  tabs?: SetupTab<T>[]
  groups?: SetupGroup[]
  groupOf?: (row: T) => string
  /** Names buttons that show one group at a time, e.g. "Category". Without it there are none. */
  groupFilterLabel?: string
  emptyText: string
}>) {
  const [typed, setTyped] = useState("")
  const [tabLabel, setTabLabel] = useState(tabs[0]?.label)
  const [picked, setPicked] = useState("")
  const all = rows ?? []
  const used = tabs.filter(({ test }) => all.some(test))
  // Archiving the last row of a tab takes the tab away with it.
  const tab = used.length > 1 ? (used.find(({ label }) => label === tabLabel) ?? used[0]) : null
  const inTab = tab ? all.filter(tab.test) : all
  const isFound = (row: T) => matches(searchText(row), typed)
  const found = inTab.filter(isFound)
  const picks = groupFilterLabel && groups && groupOf ? groupCounts(groups, inTab, groupOf, isFound) : []
  // Moving the last row out of a group takes its button away too.
  const pick = picks.find(({ id }) => (id || NO_GROUP) === picked)
  const shown = pick ? found.filter((row) => groupOf?.(row) === pick.id) : found
  const searching = typed.trim() !== ""
  const sections = groups
    ? groups
        .map((group) => ({ group, rows: shown.filter((row) => groupOf?.(row) === group.id) }))
        .filter(({ group, rows: own }) => own.length > 0 || (group.empty && !searching))
    : [{ group: null, rows: shown }]

  const search = { value: typed, onChange: setTyped, placeholder: searchLabel }
  const onTop = pinned?.(shown)

  return (
    <div className="w-full pt-6 pb-8">
      <ListHeader title={title}>
        {card && <SearchBox {...search} className="min-w-0 flex-1 basis-56 sm:w-72 sm:flex-none" />}
        {canManage && (
          <Button size="touch" onClick={onAdd}>
            <Plus />
            {addLabel}
          </Button>
        )}
      </ListHeader>
      {about && (
        <p className="max-w-prose px-4 pb-4 text-muted-foreground">
          {about}
          {!canManage && " Only an administrator can change it."}
        </p>
      )}

      <div className={cn("flex flex-wrap items-center gap-3 px-4", (!card || tab || picks.length > 1) && "pb-4")}>
        {picks.length > 1 && (
          <Pills
            label={groupFilterLabel ?? ""}
            options={[{ value: "", label: "All", count: found.length }, ...picks.map(({ id, title: name, count }) => ({ value: id || NO_GROUP, label: name, count }))]}
            value={pick ? pick.id || NO_GROUP : ""}
            onChange={setPicked}
          />
        )}
        {tab && (
          <Pills
            label="Show"
            options={used.map(({ label, test }) => ({ value: label, label, count: all.filter(test).length }))}
            value={tab.label}
            onChange={setTabLabel}
          />
        )}
        {!card && <SearchBox {...search} className="w-full sm:max-w-80" />}
        <p role="status" className="sr-only">
          {searching && `${shown.length} found`}
        </p>
      </div>

      <div className="@container mx-4">
          {onTop && <div className="pb-3">{onTop}</div>}
          {rows === null ? (
            <p className="border-t py-6 text-destructive">{LOAD_FAILED}</p>
          ) : sections.length === 0 || (!groups && shown.length === 0) ? (
            <p className="border-t py-10 text-center text-muted-foreground">
              {searching ? `Nothing here matches “${typed.trim()}”.` : emptyText}
            </p>
          ) : card ? (
            sections.map(({ group, rows: own }) => (
              <section key={group?.id ?? "all"} className="pb-6">
                {group && !pick && <h2 className="pb-3 text-xl font-extrabold tracking-tight">{group.title}</h2>}
                <ul className={cn("grid gap-3", cardsClassName)}>
                  {own.map((row) => (
                    <li key={row.id}>{card(row)}</li>
                  ))}
                </ul>
              </section>
            ))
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
                      className="border-b @max-2xl:block @max-2xl:py-3"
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
