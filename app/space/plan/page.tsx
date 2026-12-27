import { isAdmin } from "@/lib/auth/role"
import { loadAll } from "@/lib/load-all"
import { getListPlanCategories, getListPlans } from "@/lib/service"
import type { PlanCategoryDto, PlanDto } from "@/lib/service/HsService"
import { PlanList } from "./plan-list"

export default async function PlansPage() {
  const [plans, categories, canManage] = await Promise.all([
    loadAll<PlanDto>("plans", getListPlans),
    // The API returns them in the order of the website.
    loadAll<PlanCategoryDto>("plan categories", getListPlanCategories),
    isAdmin(),
  ])
  return <PlanList plans={plans} categories={categories} canManage={canManage} />
}
