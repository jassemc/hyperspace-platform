import { isAdmin } from "@/lib/auth/role"
import { loadAll } from "@/lib/load-all"
import { getListPlanCategories } from "@/lib/service"
import type { PlanCategoryListItemDto } from "@/lib/service/HsService"
import { PlanCategoryList } from "./plan-category-list"

export default async function PlanCategoriesPage() {
  const [categories, canManage] = await Promise.all([
    // The API returns them in display order, each with its plans on sale.
    loadAll<PlanCategoryListItemDto>("plan categories", getListPlanCategories),
    isAdmin(),
  ])
  return <PlanCategoryList categories={categories} canManage={canManage} />
}
