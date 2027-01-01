"use client"

import { SetupList } from "@/components/setup/setup-list"
import { rowMenu, SetupName } from "@/components/setup/setup-table"
import { StackedLabel } from "@/components/stacked-label"
import { useEditing } from "@/components/setup/use-editing"
import type { PlanCategoryListItemDto } from "@/lib/service/HsService"
import { AddPlanCategoryForm } from "./add-plan-category-form"

export const plansOnSaleText = (plans: PlanCategoryListItemDto["plansOnSale"]) =>
  plans.map(({ name, hidden }) => (hidden ? `${name} (hidden)` : name)).join(", ") || <span className="text-muted-foreground">None</span>

export function PlanCategoryList({
  categories,
  canManage,
}: Readonly<{
  categories: PlanCategoryListItemDto[] | null
  canManage: boolean
}>) {
  const { add, edit, editing, form } = useEditing<PlanCategoryListItemDto>()
  return (
    <>
      <SetupList
        title="Plan categories"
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
            head: "Plans on sale",
            stacked: "col-span-2 row-start-2",
            cell: ({ plansOnSale }) => (
              <>
                <StackedLabel>Plans on sale:</StackedLabel>
                {plansOnSaleText(plansOnSale)}
              </>
            ),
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
          ...rowMenu<PlanCategoryListItemDto>(canManage, [{ label: "Edit", onClick: edit }], ({ name }) => name),
        ]}
      />
      <AddPlanCategoryForm key={editing?.id ?? "new"} {...form} editingCategory={editing} />
    </>
  )
}
