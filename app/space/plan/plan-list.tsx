"use client"

import { useState } from "react"
import { useAddressRecord } from "@/components/beside/use-address-record"
import { useBeside } from "@/components/beside/use-beside"
import { SetupList } from "@/components/setup/setup-list"
import { useEditing } from "@/components/setup/use-editing"
import { benefitLabel } from "@/lib/benefits"
import type { PlanCategoryDto, PlanDto } from "@/lib/service/HsService"
import { openPlanAction } from "./actions"
import { AddPlanForm } from "./add-plan-form"
import { planColumns } from "./plan-columns"
import { PlanPanel } from "./plan-panel"
import { StopSellingAlert } from "./stop-selling-alert"

export function PlanList({
  plans,
  categories,
  canManage,
}: Readonly<{ plans: PlanDto[] | null; categories: PlanCategoryDto[] | null; canManage: boolean }>) {
  const { add, edit, editing, form } = useEditing<PlanDto>()
  const selected = useAddressRecord({ param: "plan", rows: plans, load: openPlanAction })
  const [stopping, setStopping] = useState<PlanDto | null>(null)
  const onEdit = canManage ? edit : undefined
  const onStop = canManage ? setStopping : undefined
  const beside = useBeside({
    selected,
    noun: "plan",
    render: (plan, place) => <PlanPanel key={plan.id} plan={plan} onEdit={onEdit} onStop={onStop} {...place} />,
  })
  // In the order of the website. A plan carries its own category, so none is
  // lost when the list of them could not be loaded.
  const known = new Map((categories ?? []).map((category) => [category.id, category]))
  for (const { category } of plans ?? []) if (category && !known.has(category.id)) known.set(category.id, category)

  return (
    <>
      <SetupList
        title="Plans"
        canManage={canManage}
        addLabel="New plan"
        onAdd={add}
        rows={plans}
        groups={[...[...known.values()].map(({ id, name }) => ({ id, title: name })), { id: "", title: "Without a category" }]}
        groupOf={({ categoryId }) => (categoryId && known.has(categoryId) ? categoryId : "")}
        groupLabel="Category"
        groupInMenu
        tabs={[
          { label: "All", test: () => true },
          { label: "On sale", test: ({ status }) => status === "active" },
          { label: "No longer sold", test: ({ status }) => status === "archived" },
        ]}
        emptyText="There are no plans yet."
        searchLabel="Find a plan"
        searchText={({ name, code, category, benefits }) => [name, code, category?.name, ...benefits.map(benefitLabel)].join(" ")}
        columns={planColumns({ hrefFor: selected.hrefFor, onOpen: beside.open, onEdit, onStop, narrow: Boolean(beside.aside) })}
        onRowClick={({ id }) => () => beside.open(id)}
        selectedId={selected.id}
        aside={beside.aside}
        // The open plan may no longer be among the rows.
        onNarrow={() => selected.id && selected.select(null)}
      />
      {beside.sheet}
      <StopSellingAlert plan={stopping} onClose={() => setStopping(null)} />
      <AddPlanForm
        key={editing?.id ?? "new"}
        {...form}
        editingPlan={editing}
        // A plan in use is replaced by a new one, so the panel moves to that.
        onSaved={(id) => selected.id && selected.id !== id && editing && selected.select(id)}
      />
    </>
  )
}
