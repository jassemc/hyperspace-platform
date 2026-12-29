import type { Metadata } from "next"
import { isAdmin } from "@/lib/auth/role"
import { loadAll } from "@/lib/load-all"
import { getListExpenseCategories } from "@/lib/service"
import type { ExpenseCategoryDto } from "@/lib/service/HsService"
import { ExpenseCategoryList } from "./expense-category-list"

export const metadata: Metadata = { title: "Expense categories" }

export default async function ExpenseCategoriesPage() {
  const [categories, canManage] = await Promise.all([
    // The API returns them in display order.
    loadAll<ExpenseCategoryDto>("expense categories", getListExpenseCategories),
    isAdmin(),
  ])
  return <ExpenseCategoryList categories={categories} canManage={canManage} />
}
