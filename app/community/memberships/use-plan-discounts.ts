"use client"

import { useEffect, useState } from "react"
import { canBeGiven, formatDiscountValue } from "@/app/billing/discounts/discount-meta"
import { getDiscount, getListDiscounts } from "@/lib/service"
import type { DiscountDto, DiscountKind, MembershipDto } from "@/lib/service/HsService"

// 100 is the API's page cap.
const listed = async (kind: DiscountKind) =>
  ((await getListDiscounts({ limit: 100, offset: 0, sort: "ASC", status: "active", kind })).results ?? []) as DiscountDto[]

/**
 * The discounts in use now, those for the plan before those for rooms. Given the membership
 * that is edited: those for the plan only, and its own one if it left that list.
 */
export function usePlanDiscounts(membership?: MembershipDto | null) {
  const [discounts, setDiscounts] = useState<DiscountDto[]>([])
  const [own, setOwn] = useState<DiscountDto | null>(null)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const ownId = membership?.discountId ?? null
  const withRooms = !membership

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      const list = (await Promise.all([listed("plan"), ...(withRooms ? [listed("resource_rate")] : [])])).flat()
      if (cancelled) return
      setDiscounts(list)
      if (!ownId || list.some(({ id }) => id === ownId)) return
      const discount = (await getDiscount(ownId)) as DiscountDto
      if (!cancelled) setOwn(discount)
    }
    load()
      .catch((error) => {
        console.error("Failed to load the discounts", error)
        if (!cancelled) setFailed(true)
      })
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
  }, [ownId, withRooms])

  const forPlan = (planId: string | undefined, soldOnce = false) => discounts.filter((discount) => canBeGiven(discount, planId, soldOnce))

  /**
   * An option for the membership's own discount when the plan no longer offers
   * it: without one, an untouched save would take the discount away. Built
   * from the membership itself when the lookup failed.
   */
  const ownOption = () => {
    if (!ownId || forPlan(membership?.planId).some(({ id }) => id === ownId)) return null
    const known = discounts.find(({ id }) => id === ownId) ?? own
    if (known) return { id: ownId, label: `${known.code}, ${formatDiscountValue(known)} (no longer offered)` }
    const copy = membership?.discount
    return { id: ownId, label: copy?.code ? `${copy.code}, ${formatDiscountValue(copy)}` : "The discount it has now" }
  }

  return { forPlan, ownOption: ownOption(), loading, failed }
}
