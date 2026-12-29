import type { Metadata } from "next"
import { loadOrNull } from "@/lib/auth/load-or-null"
import { businessToday } from "@/lib/format"
import { loadAll } from "@/lib/load-all"
import { firstParam, pageQuery, resolveSearchParams, type ListPageProps } from "@/lib/search-params"
import { getListExpenseCategories, getListExpenses } from "@/lib/service"
import type { ExpenseCategoryDto, ExpensePageDto } from "@/lib/service/HsService"
import { ExpenseList } from "./expense-list"
import { periodOf } from "./expense-values"

export const metadata: Metadata = { title: "Expenses" }

export default async function ExpensesPage({ searchParams }: Readonly<ListPageProps>) {
  const params = await resolveSearchParams(searchParams)
  const { limit, offset, q } = pageQuery(params)
  const category = firstParam(params.category) || undefined
  // The API counts days in Tunis, wherever the reader is.
  const today = businessToday()
  const period = periodOf(
    { month: firstParam(params.month), from: firstParam(params.from), to: firstParam(params.to) },
    today,
  )

  const [expenses, categories] = await Promise.all([
    loadOrNull<ExpensePageDto>("expenses", getListExpenses({ ...period, category, q, limit, offset, sort: "DESC" })),
    // The API returns them in display order.
    loadAll<ExpenseCategoryDto>("expense categories", getListExpenseCategories),
  ])

  return (
    <ExpenseList
      expenses={expenses?.results ?? null}
      count={expenses?.meta.totalItems}
      total={expenses?.total}
      categories={categories}
      category={category}
      narrowed={Boolean(category || q)}
      period={period}
      today={today}
    />
  )
}
