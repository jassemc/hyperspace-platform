"use client"

import { useEffect, useState } from "react"
import { canBeGiven } from "@/app/billing/discounts/discount-meta"
import { getListDiscounts } from "@/lib/service"
import type { DiscountDto, DiscountKind } from "@/lib/service/HsService"

// 100 is the API's page cap.
const listed = async (kind: DiscountKind) =>
  ((await getListDiscounts({ limit: 100, offset: 0, sort: "ASC", status: "active", kind })).results ?? []) as DiscountDto[]

/** The discounts in use now, those for the plan before those for rooms. */
export function usePlanDiscounts() {
  const [discounts, setDiscounts] = useState<DiscountDto[]>([])
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let cancelled = false
    Promise.all([listed("plan"), listed("resource_rate")])
      .then((lists) => !cancelled && setDiscounts(lists.flat()))
      .catch((error) => {
        console.error("Failed to load the discounts", error)
        if (!cancelled) setFailed(true)
      })
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
  }, [])

  const forPlan = (planId: string | undefined, soldOnce = false) => discounts.filter((discount) => canBeGiven(discount, planId, soldOnce))

  return { forPlan, loading, failed }
}
