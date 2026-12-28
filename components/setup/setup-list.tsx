"use client"

import { useState, type ReactNode } from "react"
import { Plus } from "lucide-react"
import { LOAD_FAILED } from "@/app/today/section"
import { FilterMenu } from "@/components/filter-menu"
import { ListHeader } from "@/components/list-page"
import { SearchBox } from "@/components/list-search"
import { Button } from "@/components/ui/button"
import { NativeSelect } from "@/components/ui/native-select"
import { cn } from "@/lib/utils"
import { splitList, type SetupGroup, type SetupTab } from "./find"
import { SetupTable, type SetupColumn } from "./setup-table"

function Pills({
  label,
  options,
  value,
  onChange,
}: Readonly<{
  label: string
  options: { value: string | null; label: string; count: number }[]
  value: string | null
  onChange: (value: string | null) => void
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
  cardsClassName,
  canManage,
  addLabel,
  onAdd,
  rows,
  columns = [],
  card,
  onRowClick,
  selectedId,
  aside,
  onNarrow,
  searchLabel,
  searchText,
  tabs = [],
  startTab,
  groups,
  groupOf,
  groupLabel = "",
  groupInMenu = false,
  emptyText,
}: Readonly<{
  title: string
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
  /** Draws each row as a card instead. */
  card?: (row: T) => ReactNode
  onRowClick?: (row: T) => (() => void) | undefined
  selectedId?: string | null
  /** Sits beside the rows, under the buttons, so opening it moves neither. */
  aside?: ReactNode
  /** The search or a button changed which rows are shown. */
  onNarrow?: () => void
  searchLabel: string
  searchText: (row: T) => string
  tabs?: SetupTab<T>[]
  /** The tab open at first, when it is not the first one. */
  startTab?: string
  /** Buttons that show one group at a time, which also give the rows their order. */
  groups?: SetupGroup[]
  groupOf?: (row: T) => string
  /** What the groups are, e.g. "Category". */
  groupLabel?: string
  /** Puts the groups behind the filter icon instead of in buttons of their own. */
  groupInMenu?: boolean
  emptyText: string
}>) {
  const [typed, setTyped] = useState("")
  const [tabLabel, setTabLabel] = useState<string | undefined>(startTab ?? tabs[0]?.label)
  const [picked, setPicked] = useState<string | null>(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const list = splitList({ rows: rows ?? [], typed, searchText, tabs, tabLabel, groups, groupOf, picked })
  const { shown, pick, picks, tab } = list
  const searching = typed.trim() !== ""
  const showTabs = Boolean(rows?.length) && list.tabs.length > 1
  const showPicks = Boolean(rows?.length) && picks.length > 1

  const narrow = <V,>(change: (value: V) => void) => (value: V) => {
    change(value)
    onNarrow?.()
  }
  // Each choice closes the menu, so the rows it changed are in view.
  const choose = (id: string | null) => {
    setMenuOpen(false)
    narrow(setPicked)(id)
  }
  const nothing = searching
    ? `Nothing here matches “${typed.trim()}”.`
    : (pick?.empty ?? (rows?.length ? "Nothing here with these filters." : emptyText))

  return (
    <div className="w-full pt-6 pb-8">
      <ListHeader title={title}>
        <SearchBox
          value={typed}
          onChange={narrow(setTyped)}
          placeholder={searchLabel}
          className="min-w-0 flex-1 basis-56 sm:w-72 sm:flex-none"
        />
        {canManage && (
          <Button size="touch" onClick={onAdd}>
            <Plus />
            {addLabel}
          </Button>
        )}
      </ListHeader>
      <p role="status" className="sr-only">
        {searching && `${shown.length} found`}
      </p>

      {(showTabs || showPicks) && (
        <div className="flex flex-col items-start gap-3 px-4 pb-4">
          <div className="flex w-full flex-wrap items-center gap-3">
            {showTabs && tab && (
              <Pills
                label="Show"
                options={list.tabs.map(({ label, count }) => ({ value: label, label, count }))}
                value={tab.label}
                onChange={narrow((label: string | null) => setTabLabel(label ?? undefined))}
              />
            )}
            {showPicks && groupInMenu && (
              <div className="ml-auto">
                <FilterMenu
                  open={menuOpen}
                  onOpenChange={setMenuOpen}
                  chosen={pick ? 1 : 0}
                  onClear={pick && (() => choose(null))}
                >
                  <label className="grid gap-1.5">
                    <span className="text-sm font-bold">{groupLabel}</span>
                    <NativeSelect
                      className="h-11 rounded-lg"
                      // By place: the rows of no group have an empty id, as "Any" has.
                      value={pick ? String(picks.findIndex(({ id }) => id === pick.id)) : ""}
                      onChange={({ target }) => choose(target.value ? picks[Number(target.value)].id : null)}
                    >
                      <option value="">Any</option>
                      {picks.map(({ id, title: name, count }, index) => (
                        <option key={id} value={index}>
                          {name} ({count})
                        </option>
                      ))}
                    </NativeSelect>
                  </label>
                </FilterMenu>
              </div>
            )}
          </div>
          {showPicks && !groupInMenu && (
            <Pills
              label={groupLabel}
              options={[
                { value: null, label: `Every ${groupLabel.toLowerCase()}`, count: list.found },
                ...picks.map(({ id, title: name, count }) => ({ value: id, label: name, count })),
              ]}
              value={pick ? pick.id : null}
              onChange={narrow(setPicked)}
            />
          )}
        </div>
      )}

      <div className="lg:flex lg:items-start">
        <div className="@container mx-4 min-w-0 flex-1">
          {rows === null ? (
            <p className="border-t py-6 text-destructive">{LOAD_FAILED}</p>
          ) : !card ? (
            <SetupTable rows={shown} columns={columns} onRowClick={onRowClick} selectedId={selectedId} emptyText={nothing} />
          ) : shown.length === 0 ? (
            <p className="border-t py-10 text-center text-muted-foreground">{nothing}</p>
          ) : (
            <ul className={cn("grid gap-3", cardsClassName)}>
              {shown.map((row) => (
                <li key={row.id}>{card(row)}</li>
              ))}
            </ul>
          )}
        </div>
        {aside}
      </div>
    </div>
  )
}
