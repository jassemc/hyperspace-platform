"use client"

import { SetupList } from "@/components/setup/setup-list"
import { rowMenu, SetupName } from "@/components/setup/setup-table"
import { useEditing } from "@/components/setup/use-editing"
import { StackedLabel } from "@/components/stacked-label"
import { StatusTag } from "@/components/status-tag"
import type { ExpenseCategoryDto } from "@/lib/service/HsService"
import { AddExpenseCategoryForm } from "./add-expense-category-form"

export function ExpenseCategoryList({
  categories,
  canManage,
}: Readonly<{ categories: ExpenseCategoryDto[] | null; canManage: boolean }>) {
  const { add, edit, editing, form } = useEditing<ExpenseCategoryDto>()
  return (
    <>
      <SetupList
        title="Expense categories"
        canManage={canManage}
        addLabel="New category"
        onAdd={add}
        rows={categories}
        onRowClick={(category) => (canManage ? () => edit(category) : undefined)}
        emptyText="There are no categories yet."
        searchLabel="Find a category"
        searchText={({ name, description }) => [name, description].join(" ")}
        columns={[
          {
            head: "Name",
            stacked: "col-start-1 row-start-1 min-w-0",
            cell: (category) => (
              <SetupName below={category.description} onEdit={canManage ? () => edit(category) : undefined}>
                {category.name}
              </SetupName>
            ),
          },
          {
            head: "Used first",
            stacked: "col-span-2 row-start-2",
            cell: ({ isDefault }) => isDefault && <StatusTag tone="plain">Default</StatusTag>,
          },
          {
            head: "Place in the list",
            className: "text-right tabular-nums",
            stacked: "col-span-2 row-start-3",
            cell: ({ sortOrder }) => (
              <>
                <StackedLabel>Place in the list:</StackedLabel>
                {sortOrder}
              </>
            ),
          },
          ...rowMenu<ExpenseCategoryDto>(canManage, [{ label: "Edit", onClick: edit }], ({ name }) => name),
        ]}
      />
      <AddExpenseCategoryForm
        key={editing?.id ?? "new"}
        {...form}
        editingCategory={editing}
        nextPlace={Math.max(0, ...(categories ?? []).map(({ sortOrder }) => sortOrder)) + 1}
      />
    </>
  )
}
