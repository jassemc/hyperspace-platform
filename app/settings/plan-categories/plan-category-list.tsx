"use client"

import { rowActions, SetupList, SetupName } from "@/components/setup/setup-list"
import { useEditing } from "@/components/setup/use-editing"
import type { PlanCategoryDto } from "@/lib/service/HsService"
import { AddPlanCategoryForm } from "./add-plan-category-form"

export function PlanCategoryList({
  categories,
  plansIn,
  canManage,
}: Readonly<{
  categories: PlanCategoryDto[] | null
  /** The plans on sale by category id; null when they could not be loaded. */
  plansIn: Record<string, string[]> | null
  canManage: boolean
}>) {
  const { add, edit, editing, form } = useEditing<PlanCategoryDto>()
  return (
    <>
      <SetupList
        title="Plan categories"
        about="The website shows plans in these groups, in this order."
        canManage={canManage}
        addLabel="New category"
        onAdd={add}
        rows={categories}
        emptyText="There are no categories yet."
        searchLabel="Find a category"
        searchText={({ name, description }) => [name, description].join(" ")}
        columns={[
          {
            head: "Name",
            cell: (category) => (
              <SetupName below={category.description} onEdit={canManage ? () => edit(category) : undefined}>
                {category.name}
              </SetupName>
            ),
          },
          {
            head: "Plans on sale",
            cell: ({ id }) =>
              plansIn ? (
                (plansIn[id]?.join(", ") ?? <span className="text-muted-foreground">None</span>)
              ) : (
                <span className="text-destructive">Could not load</span>
              ),
          },
          { head: "Place in the list", className: "text-right tabular-nums", cell: ({ sortOrder }) => String(sortOrder) },
          ...rowActions<PlanCategoryDto>(canManage, [{ label: "Edit", onClick: edit }], ({ name }) => name),
        ]}
      />
      <AddPlanCategoryForm key={editing?.id ?? "new"} {...form} editingCategory={editing} />
    </>
  )
}
