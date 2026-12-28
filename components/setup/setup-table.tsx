"use client"

import type { ReactNode } from "react"
import { Archive, Edit, type LucideIcon } from "lucide-react"
import { RecordMenu } from "@/components/record/record-menu"
import { isRowClick } from "@/components/row-click"
import { RowButton } from "@/components/row-link"
import { DropdownMenuItem } from "@/components/ui/dropdown-menu"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { cn } from "@/lib/utils"

export interface SetupColumn<T> {
  head: string
  cell: (row: T) => ReactNode
  /** On the heading and on every cell, e.g. right-aligned figures. */
  className?: string
  /** Where the cell goes in a stacked row on a phone, e.g. "col-start-2 row-start-1". */
  stacked?: string
  /** The menu, which needs no heading. */
  actions?: boolean
}

/** The rows of a set up page in the frame of every list, each a block on a phone. */
export function SetupTable<T extends { id: string }>({
  rows,
  columns,
  onRowClick,
  selectedId,
  emptyText,
}: Readonly<{
  rows: T[]
  columns: SetupColumn<T>[]
  /** What a click anywhere on the row does; undefined for a row that does not open. */
  onRowClick?: (row: T) => (() => void) | undefined
  /** The row whose record is open beside the list. */
  selectedId?: string | null
  emptyText: ReactNode
}>) {
  return (
    <div className="overflow-hidden rounded-xl border">
      <Table role="table" className="text-base @max-2xl:block @2xl:[&_:is(th,td):first-child]:pl-4 @2xl:[&_:is(th,td):last-child]:pr-4">
        <TableHeader role="rowgroup" className="@max-2xl:hidden">
          <TableRow role="row" className="hover:bg-transparent">
            {columns.map(({ head, className, actions }) => (
              <TableHead key={head} role="columnheader" className={cn("text-sm", className)}>
                <span className={cn(actions && "sr-only")}>{head}</span>
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody role="rowgroup" className="@max-2xl:block">
          {rows.length === 0 && (
            <TableRow role="row" className="hover:bg-transparent @max-2xl:block">
              <TableCell
                role="cell"
                colSpan={columns.length}
                className="h-40 text-center whitespace-normal text-muted-foreground @max-2xl:grid @max-2xl:place-items-center"
              >
                {emptyText}
              </TableCell>
            </TableRow>
          )}
          {rows.map((row) => {
            const open = onRowClick?.(row)
            return (
              <TableRow
                key={row.id}
                role="row"
                aria-current={row.id === selectedId || undefined}
                onClick={open && ((event) => isRowClick(event) && open())}
                className={cn(
                  "aria-[current]:bg-tint @max-2xl:grid @max-2xl:grid-cols-[1fr_auto] @max-2xl:gap-x-3 @max-2xl:gap-y-1 @max-2xl:px-4 @max-2xl:py-3",
                  open && "cursor-pointer",
                )}
              >
                {columns.map(({ head, cell, className, stacked }) => {
                  const content = cell(row)
                  return (
                    <TableCell
                      key={head}
                      role="cell"
                      className={cn(
                        "py-3 whitespace-normal",
                        className,
                        "@max-2xl:p-0 @max-2xl:text-left @max-2xl:whitespace-normal",
                        stacked,
                        // Nothing to say is worth no line of its own on a phone.
                        !content && "@max-2xl:hidden",
                      )}
                    >
                      {content}
                    </TableCell>
                  )
                })}
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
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
    <div className="flex flex-col items-start wrap-break-word">
      {onEdit ? <RowButton onClick={onEdit}>{children}</RowButton> : <span className="font-bold">{children}</span>}
      {below && <span className="max-w-prose text-muted-foreground">{below}</span>}
    </div>
  )
}

const ACTION_ICONS: Record<"Edit" | "Archive", LucideIcon> = { Edit, Archive }

/** The "⋯" at the end of a row, for admins only. */
export function rowMenu<T>(
  canManage: boolean,
  actions: { label: keyof typeof ACTION_ICONS; onClick: (row: T) => void; danger?: boolean }[],
  nameOf: (row: T) => string,
  /** Leaves out the menu of a row that can no longer change. */
  canChange: (row: T) => boolean = () => true,
): SetupColumn<T>[] {
  if (!canManage) return []
  return [
    {
      head: "Actions",
      actions: true,
      className: "text-right @2xl:w-px",
      stacked: "col-start-2 row-start-1 justify-self-end",
      cell: (row) =>
        canChange(row) && (
          <RecordMenu label={nameOf(row)}>
            {actions.map(({ label, onClick, danger }) => {
              const Icon = ACTION_ICONS[label]
              return (
                <DropdownMenuItem key={label} variant={danger ? "destructive" : "default"} onSelect={() => onClick(row)}>
                  <Icon />
                  {label}
                </DropdownMenuItem>
              )
            })}
          </RecordMenu>
        ),
    },
  ]
}
