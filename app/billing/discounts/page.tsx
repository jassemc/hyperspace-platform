import { isAdmin } from "@/lib/auth/role"
import { loadAll } from "@/lib/load-all"
import { getListDiscounts, getListPlans, getListResourceRates } from "@/lib/service"
import type { DiscountDto, PlanDto, ResourceRateDto } from "@/lib/service/HsService"
import { DiscountList } from "./discount-list"

const names = (rows: { id: string; name: string }[] | null) => Object.fromEntries((rows ?? []).map(({ id, name }) => [id, name]))

export default async function DiscountsPage() {
  const [discounts, plans, rates, canManage] = await Promise.all([
    loadAll<DiscountDto>("discounts", getListDiscounts),
    // Discounts carry only the ids of what they apply to.
    loadAll<PlanDto>("plans", getListPlans),
    loadAll<ResourceRateDto>("room prices", getListResourceRates),
    isAdmin(),
  ])
  return <DiscountList discounts={discounts} planNames={names(plans)} rateNames={names(rates)} canManage={canManage} />
}
