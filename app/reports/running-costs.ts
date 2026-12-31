import type { ExpenseBreakdownDto, RunningCostsMonthDto } from "@/lib/service/HsService"
import { addUp } from "./add-up"

export interface CategoryCosts {
  id: string
  name: string
  /** One figure for each month asked for, in their order. */
  perMonth: number[]
  total: number
}

/** What each category cost in these months, the largest first. One with nothing in them is left out. */
export function byCategory(rows: ExpenseBreakdownDto[], months: string[]): CategoryCosts[] {
  const costs = new Map<string, CategoryCosts>()
  for (const { categoryId: id, name, month, amount } of rows) {
    const place = months.indexOf(month)
    if (place === -1) continue
    const category = costs.get(id) ?? { id, name, perMonth: months.map(() => 0), total: 0 }
    category.perMonth[place] = addUp([category.perMonth[place], amount])
    category.total = addUp([category.total, amount])
    costs.set(id, category)
  }
  return [...costs.values()].filter(({ total }) => total > 0).sort((a, b) => b.total - a.total)
}

export const sumSpent = (months: Pick<RunningCostsMonthDto, "spent">[]): number => addUp(months.map(({ spent }) => spent))
