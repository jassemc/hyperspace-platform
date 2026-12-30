import { loadOrNull } from "@/lib/auth/load-or-null"
import { pageResult } from "@/lib/search-params"
import { getListBookings, getListMemberships } from "@/lib/service"
import type { BookingDto, MemberMembershipsSummaryDto, MembershipDto } from "@/lib/service/HsService"
import { planNow, type PlanNow } from "./account"

type Customer = { memberId: string } | { companyId: string }

/**
 * The plan a customer holds itself. The summary has only the newest five, and
 * a company's also has those of its people, so past five the API is asked.
 * `loaded` is false when it could not say.
 */
export async function currentPlan(
  customer: Customer,
  { items, total }: MemberMembershipsSummaryDto,
): Promise<{ loaded: boolean; plan: PlanNow | null }> {
  if (total <= items.length) {
    const own = "companyId" in customer ? items.filter((item) => item.companyId === customer.companyId) : items
    return { loaded: true, plan: planNow(own) }
  }
  const pages = await loadOrNull(
    "current plan",
    Promise.all(
      (["active", "paused", "pending"] as const).map((status) =>
        getListMemberships({ limit: 1, offset: 0, sort: "DESC", status, dayPass: "memberId" in customer ? false : undefined, ...customer }),
      ),
    ),
  )
  if (!pages) return { loaded: false, plan: null }
  const [active, paused, pending] = pages.map((page) => pageResult<MembershipDto>(page))
  const plan = planNow([...active.results, ...paused.results, ...pending.results])
  return { loaded: true, plan: plan && { ...plan, more: Math.max(0, active.total - 1) } }
}

/** Bookings asked for but not answered yet; the summary has confirmed ones only. Null when not loaded. */
export async function waitingBookings(customer: Customer): Promise<{ results: BookingDto[]; total: number } | null> {
  const page = await loadOrNull(
    "waiting bookings",
    getListBookings({
      limit: 5,
      offset: 0,
      sort: "ASC",
      status: "pending",
      from: new Date().toISOString(),
      ...customer,
    }),
  )
  return page && pageResult<BookingDto>(page)
}
