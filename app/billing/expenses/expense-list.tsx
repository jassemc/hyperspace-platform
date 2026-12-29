"use client"

import { useState } from "react"
import { Plus } from "lucide-react"
import { monthYear, type DateRange } from "@/app/reports/report-range"
import { DataTable } from "@/components/data-table"
import { ListHeader } from "@/components/list-page"
import { rangeText, toInstants } from "@/components/pickers/range-filter"
import { RowButton } from "@/components/row-link"
import { Button } from "@/components/ui/button"
import { formatCalendarDate, formatSum } from "@/lib/format"
import type { ExpenseCategoryDto, ExpenseDto } from "@/lib/service/HsService"
import { DEFAULT_TIMEZONE } from "@/lib/timezone"
import { ExpenseForm } from "./expense-form"
import { EXPENSE_METHODS } from "./expense-values"
import { MonthSelect } from "./month-select"

export function ExpenseList({
  expenses,
  count,
  total,
  categories,
  category,
  narrowed,
  month,
  dates,
  today,
}: Readonly<{
  /** Null when they could not be loaded, which must not read as none. */
  expenses: ExpenseDto[] | null
  count?: number
  /** Of every expense that matches, on all pages. The API sends it to admins only. */
  total?: number
  categories: ExpenseCategoryDto[] | null
  category?: string
  /** A category or a search leaves some of the days' expenses out. */
  narrowed: boolean
  month: string
  /** Days chosen in place of the month. */
  dates: DateRange | null
  today: string
}>) {
  /** What the form is open for: a new expense, this one, or nothing. */
  const [open, setOpen] = useState<"new" | ExpenseDto | null>(null)

  const chosen = dates && toInstants(dates, DEFAULT_TIMEZONE)

  return (
    <div className="w-full pt-6 pb-8">
      <ListHeader title="Expenses">
        <Button size="touch" onClick={() => setOpen("new")}>
          <Plus />
          Record expense
        </Button>
      </ListHeader>
      <DataTable
        data={expenses}
        totalCount={count}
        serverSearch
        searchPlaceholder="Find an expense"
        keepParams={["month"]}
        emptyText={`No expenses recorded in ${monthYear(month)}.`}
        tools={<MonthSelect month={dates ? null : month} today={today} />}
        // The API counts days in Tunis, wherever the reader is.
        timeZone={DEFAULT_TIMEZONE}
        filters={[
          {
            kind: "dateRange",
            label: "Dates",
            fromKey: "from",
            toKey: "to",
            fromValue: chosen?.fromIso,
            toValue: chosen?.toIso,
            presets: [
              { label: "Last 7 days", days: 6 },
              { label: "Last 30 days", days: 29 },
              { label: "Last 90 days", days: 89 },
            ],
          },
          {
            key: "category",
            label: "Category",
            value: category,
            options: (categories ?? []).map(({ id, name }) => ({ value: id, label: name })),
          },
        ]}
        onRowClick={setOpen}
        footer={
          total !== undefined && (
            <p className="flex justify-between gap-4 border-t bg-muted/50 px-4 py-3 font-bold">
              <span>
                Total for {dates ? rangeText(dates) : monthYear(month)}
                {narrowed && ", with these filters"}
              </span>
              <span className="shrink-0 tabular-nums">{formatSum(total)}</span>
            </p>
          )
        }
        stacked
        framed
        columns={[
          {
            id: "spentOn",
            header: "Date",
            meta: { stacked: "col-span-2 row-start-2 text-muted-foreground" },
            cell: ({ row }) => formatCalendarDate(row.original.spentOn),
          },
          {
            id: "category",
            header: "Category",
            meta: { stacked: "col-start-1 row-start-3" },
            cell: ({ row }) => row.original.category.name,
          },
          {
            id: "description",
            header: "What",
            meta: { className: "whitespace-normal wrap-anywhere", stacked: "col-start-1 row-start-1" },
            cell: ({ row }) => <RowButton onClick={() => setOpen(row.original)}>{row.original.description}</RowButton>,
          },
          {
            id: "method",
            header: "Paid by",
            meta: { stacked: "col-start-2 row-start-3 justify-self-end text-muted-foreground" },
            cell: ({ row }) => EXPENSE_METHODS.find(({ value }) => value === row.original.method)?.label,
          },
          {
            id: "amount",
            header: "Amount",
            meta: { className: "text-right tabular-nums", stacked: "col-start-2 row-start-1 font-bold" },
            cell: ({ row }) => formatSum(row.original.amount),
          },
        ]}
      />
      {open && (
        <ExpenseForm expense={open === "new" ? undefined : open} categories={categories} onClose={() => setOpen(null)} />
      )}
    </div>
  )
}
