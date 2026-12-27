"use client"

import { useAddressRecord } from "@/components/beside/use-address-record"
import { useBeside } from "@/components/beside/use-beside"
import { RowOpener } from "@/components/row-link"
import { rowActions, SetupList } from "@/components/setup/setup-list"
import { useEditing } from "@/components/setup/use-editing"
import { benefitLabel, sortBenefits } from "@/lib/benefits"
import { formatPriceHt, formatSum, priceTtc } from "@/lib/format"
import type { PlanCategoryDto, PlanDto } from "@/lib/service/HsService"
import { openPlanAction } from "./actions"
import { AddPlanForm } from "./add-plan-form"
import { PlanPanel } from "./plan-panel"
import { paid } from "./plan-words"

export function PlanList({
  plans,
  categories,
  canManage,
}: Readonly<{ plans: PlanDto[] | null; categories: PlanCategoryDto[] | null; canManage: boolean }>) {
  const { add, edit, editing, form } = useEditing<PlanDto>()
  const selected = useAddressRecord({ param: "plan", rows: plans, load: openPlanAction })
  const beside = useBeside({
    selected,
    noun: "plan",
    render: (plan, place) => <PlanPanel key={plan.id} plan={plan} onEdit={canManage ? edit : undefined} {...place} />,
  })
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
        tabs={[
          { label: "On sale", test: ({ status }) => status === "active" },
          { label: "No longer sold", test: ({ status }) => status === "archived" },
        ]}
        emptyText="There are no plans yet."
        searchLabel="Find a plan"
        searchText={({ name, code, category, benefits }) => [name, code, category?.name, ...benefits.map(benefitLabel)].join(" ")}
        selectedId={selected.id}
        aside={beside.aside}
        columns={[
          {
            head: "Name",
            className: "min-w-36",
            cell: ({ id, name, hidden }) => (
              <div className="flex flex-col items-start">
                <RowOpener id={id} href={selected.hrefFor(id)} onOpen={() => beside.open(id)} className="@max-2xl:min-h-11">
                  {name}
                </RowOpener>
                {hidden && <span className="text-muted-foreground">Hidden</span>}
              </div>
            ),
          },
          {
            head: "Includes",
            cell: ({ benefits }) => sortBenefits(benefits).map(benefitLabel).join(", ") || null,
          },
          {
            head: "On it now",
            className: "text-right tabular-nums",
            cell: ({ activeMemberships }) => String(activeMemberships),
          },
          {
            head: "With VAT",
            className: "text-right whitespace-nowrap tabular-nums",
            cell: (plan) => (
              <>
                <span className="font-bold">{formatSum(priceTtc(plan.priceHt, plan.vatRate))}</span>
                <span className="block text-muted-foreground @max-2xl:inline @max-2xl:before:content-[',_']">
                  {paid(plan).toLowerCase()}
                </span>
                <span className="sr-only">, {formatPriceHt(plan.priceHt)} before VAT</span>
              </>
            ),
          },
          ...rowActions<PlanDto>(canManage, [{ label: "Edit", onClick: edit }], ({ name }) => name, ({ status }) => status === "active"),
        ]}
      />
      <AddPlanForm
        key={editing?.id ?? "new"}
        {...form}
        editingPlan={editing}
        // A plan in use is replaced by a new one, so the panel moves to that.
        onSaved={(id) => selected.id && selected.id !== id && editing && selected.select(id)}
      />
      {beside.sheet}
    </>
  )
}
