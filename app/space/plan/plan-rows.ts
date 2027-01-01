import { planTiles } from "@/app/space/resources/card-facts"
import { type AddRow, inGroups } from "@/components/form/add-list"
import { formatHtAsTtc } from "@/lib/format"
import type { PlanDto } from "@/lib/service/HsService"

/** Plans to choose from, by category and the cheapest first. */
export function planRows(plans: PlanDto[]): AddRow[] {
  const rows = plans
    .toSorted((a, b) => a.priceHt - b.priceHt)
    .map((plan) => ({
      id: plan.id,
      title: plan.name,
      detail: [planTiles([plan])[0].note, plan.hidden && "hidden from the website", plan.status === "archived" && "no longer sold"].filter(Boolean).join(", "),
      amount: formatHtAsTtc(plan.priceHt, plan.vatRate),
      group: plan.category?.name,
    }))
  return inGroups(rows).flatMap((group) => group.rows)
}
