import { isAdmin } from "@/lib/auth/role"
import { loadAll } from "@/lib/load-all"
import { getListPlanCategories, getListPlans } from "@/lib/service"
import type { PlanCategoryDto, PlanDto } from "@/lib/service/HsService"
import { PlanCategoryList } from "./plan-category-list"

export default async function PlanCategoriesPage() {
  const [categories, plans, canManage] = await Promise.all([
    // The API returns them in display order.
    loadAll<PlanCategoryDto>("plan categories", getListPlanCategories),
    loadAll<PlanDto>("plans", getListPlans),
    isAdmin(),
  ])
  const plansIn: Record<string, string[]> = {}
  for (const { categoryId, name, status, hidden } of plans ?? []) {
    if (categoryId && status === "active") (plansIn[categoryId] ??= []).push(hidden ? `${name} (hidden)` : name)
  }
  return <PlanCategoryList categories={categories} plansIn={plans && plansIn} canManage={canManage} />
}
