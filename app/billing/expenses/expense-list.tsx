"use client"

import { useState } from "react"
import { Plus } from "lucide-react"
import { monthYear } from "@/app/reports/report-range"
import { DataTable } from "@/components/data-table"
import { ListHeader } from "@/components/list-page"
import { RowButton } from "@/components/row-link"
import { Button } from "@/components/ui/button"
import { formatCalendarDate, formatSum } from "@/lib/format"
import type { ExpenseCategoryDto, ExpenseDto } from "@/lib/service/HsService"
import { ExpenseLine } from "./expense-line"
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
  today,
}: Readonly<{
  /** Null when they could not be loaded, which must not read as none. */
  expenses: ExpenseDto[] | null
  count?: number
  /** Of every expense that matches, on all pages. The API sends it to admins only. */
  total?: number
  categories: ExpenseCategoryDto[] | null
  category?: string
  /** A category or a search leaves some of the month out. */
  narrowed: boolean
  month: string
  today: string
}>) {
  /** The line that is open: for a new expense, for the one with this id, or none. */
  const [open, setOpen] = useState<"new" | string | null>(null)
  const close = () => setOpen(null)
  // An expense moved to another month takes its line with it.
  if (open && open !== "new" && expenses && !expenses.some(({ id }) => id === open)) close()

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
        tools={<MonthSelect month={month} today={today} />}
        filters={[
          {
            key: "category",
            label: "Category",
            value: category,
            options: (categories ?? []).map(({ id, name }) => ({ value: id, label: name })),
          },
        ]}
        pinned={
          open === "new" && (
            <div className="rounded-xl border bg-secondary/50 p-4">
              <ExpenseLine categories={categories} today={today} onClose={close} />
            </div>
          )
        }
        rowForm={(expense) =>
          expense.id === open && <ExpenseLine expense={expense} categories={categories} today={today} onClose={close} />
        }
        onRowClick={({ id }) => setOpen(id)}
        footer={
          total !== undefined && (
            <p className="flex justify-between gap-4 border-t bg-muted/50 px-4 py-3 font-bold">
              <span>
                Total for {monthYear(month)}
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
            cell: ({ row }) => <RowButton onClick={() => setOpen(row.original.id)}>{row.original.description}</RowButton>,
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
    </div>
  )
}
