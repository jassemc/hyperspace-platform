import { cache } from "react"
import { unstable_cache } from "next/cache"
import type { RequestParams } from "@hscowork/service-generator/runtime"
import { daysIn } from "@/app/reports/report-range"
import { getAccessToken } from "@/lib/auth/session"
import { STATS_CACHE_TAGS } from "@/lib/cache-tags"
import {
  getAnalyticsReceived,
  getAnalyticsRunningCosts,
  getChargeStats,
  getExpenseStats,
  getInvoiceStats,
  getPaymentStats,
} from "@/lib/service"
import type { ChargeStatsDto, ExpenseStatsDto, InvoiceStatsDto, PaymentStatsDto } from "@/lib/service/HsService"

/** Five minutes: the safety net for writes the actions never see (website onboarding, backend jobs). */
export const STATS_TTL_SECONDS = 300

/**
 * Stats survive across requests — a tab switch re-renders the page but must
 * not re-ask the API — and are dropped when this domain's actions call
 * revalidateTag(tag). The caller's token is read OUTSIDE the cached function
 * (cookies() is not allowed inside) and reaches the request through the
 * closure, which unstable_cache does not key on: staff share one entry per
 * argument tuple, which is right for aggregates that carry no per-user data.
 * Failures throw inside so they are never cached; the outer wrapper turns
 * them into null like before.
 */
export function cachedStats<Args extends (string | undefined)[], Result>(
  tag: string,
  load: (params: RequestParams, ...args: Args) => Promise<Result>,
  /** Set it when two loaders share a tag: the cache tells entries apart by this and the arguments alone. */
  key: string = tag,
): (...args: Args) => Promise<Result | null> {
  return cache(async (...args: Args): Promise<Result | null> => {
    try {
      const token = await getAccessToken()
      if (!token) return await load({}, ...args)
      const params: RequestParams = { secure: false, headers: { Authorization: `Bearer ${token}` } }
      const cached = unstable_cache((...inner: Args) => load(params, ...inner), [key], {
        tags: [tag],
        revalidate: STATS_TTL_SECONDS,
      })
      return await cached(...args)
    } catch (error) {
      console.warn(`Failed to load ${key}`, error)
      return null
    }
  })
}

// The money on Today, which refreshes itself every minute.

export const paymentStats = cachedStats<[from: string, to: string], PaymentStatsDto>(
  STATS_CACHE_TAGS.payments,
  async (params, from, to) => (await getPaymentStats({ from, to }, params)) as PaymentStatsDto,
)

export const invoiceStats = cachedStats<[], InvoiceStatsDto>(
  STATS_CACHE_TAGS.invoices,
  async (params) => (await getInvoiceStats(params)) as InvoiceStatsDto,
)

export const chargeStats = cachedStats<[], ChargeStatsDto>(
  STATS_CACHE_TAGS.charges,
  async (params) => (await getChargeStats(params)) as ChargeStatsDto,
)

export const expenseStats = cachedStats<[from: string, to: string], ExpenseStatsDto>(
  STATS_CACHE_TAGS.expenses,
  async (params, from, to) => (await getExpenseStats({ from, to }, params)) as ExpenseStatsDto,
)

/** What came in on each day, oldest first. Admins only, like every figure of Reports. */
export const dailyReceived = cachedStats<[from: string, to: string], number[]>(
  STATS_CACHE_TAGS.payments,
  async (params, from, to) => {
    const days = await getAnalyticsReceived({ from, to, groupBy: "day" }, params)
    return days.map(({ receivedTtc }) => receivedTtc)
  },
  "stats:received-by-day",
)

/** What was spent on each day, oldest first. */
export const dailySpent = cachedStats<[from: string, to: string], number[]>(
  STATS_CACHE_TAGS.expenses,
  async (params, from, to) => {
    const days = await getAnalyticsRunningCosts({ from, to, groupBy: "day" }, params)
    // The answer leaves out the days with nothing in them.
    return daysIn({ from, to }).map((day) => days.find(({ month }) => month === day)?.spent ?? 0)
  },
  "stats:spent-by-day",
)
