"use client"

import { useAddressRecord } from "@/components/beside/use-address-record"
import { useOpenCards } from "@/components/cards/use-open-cards"
import { SetupList } from "@/components/setup/setup-list"
import { useEditing } from "@/components/setup/use-editing"
import { benefitLabel } from "@/lib/benefits"
import type { PlanCategoryDto, PlanDto } from "@/lib/service/HsService"
import { openPlanAction } from "./actions"
import { AddPlanForm } from "./add-plan-form"
import { PlanCard } from "./plan-card"

export function PlanList({
  plans,
  categories,
  canManage,
}: Readonly<{ plans: PlanDto[] | null; categories: PlanCategoryDto[] | null; canManage: boolean }>) {
  const { add, edit, editing, form } = useEditing<PlanDto>()
  const selected = useAddressRecord({ param: "plan", rows: plans, load: openPlanAction })
  const { cardProps, pinned } = useOpenCards(selected, "plan")
  const card = (plan: PlanDto) => (
    <PlanCard key={plan.id} plan={plan} onEdit={canManage ? edit : undefined} {...cardProps(plan.id)} />
  )
  // In the order of the website. A plan carries its own category, so none is
  // lost when the list of them could not be loaded.
  const known = new Map((categories ?? []).map((category) => [category.id, category]))
  for (const { category } of plans ?? []) if (category && !known.has(category.id)) known.set(category.id, category)

  return (
    <>
      <SetupList
        title="Plans"
        about="What people can sign up to. The website shows them in these groups."
        canManage={canManage}
        addLabel="New plan"
        onAdd={add}
        rows={plans}
        groups={[...[...known.values()].map(({ id, name }) => ({ id, title: name })), { id: "", title: "Without a category" }]}
        groupOf={({ categoryId }) => (categoryId && known.has(categoryId) ? categoryId : "")}
        groupFilterLabel="Category"
        tabs={[
          { label: "On sale", test: ({ status }) => status === "active" },
          { label: "No longer sold", test: ({ status }) => status === "archived" },
        ]}
        emptyText="There are no plans yet."
        searchLabel="Find a plan"
        searchText={({ name, code, category, benefits }) => [name, code, category?.name, ...benefits.map(benefitLabel)].join(" ")}
        card={card}
        pinned={(shown) => pinned(shown, card)}
      />
      <AddPlanForm
        key={editing?.id ?? "new"}
        {...form}
        editingPlan={editing}
        // A plan in use is replaced by a new one, so the open card moves to that.
        onSaved={(id) => selected.id && selected.id !== id && editing && selected.select(id)}
      />
    </>
  )
}
