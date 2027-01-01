"use client"

import { canBeGiven } from "@/app/billing/discounts/discount-meta"
import { readList } from "@/components/form/read-list"
import { useList } from "@/components/form/use-list"
import type { DiscountDto } from "@/lib/service/HsService"

const loadPlanDiscounts = () => readList("discounts", "plan")
const loadRoomDiscounts = () => readList("discounts", "resource_rate")

/** The discounts in use now, those for the plan before those for rooms. */
export function usePlanDiscounts() {
  const ofPlans = useList<DiscountDto>(loadPlanDiscounts)
  const ofRooms = useList<DiscountDto>(loadRoomDiscounts)
  const failed = ofPlans.failed || ofRooms.failed
  const both = ofPlans.items && ofRooms.items && [...ofPlans.items, ...ofRooms.items]

  const forPlan = (planId: string | undefined, soldOnce = false) => (both ?? []).filter((discount) => canBeGiven(discount, planId, soldOnce))

  return { forPlan, loading: !both && !failed, failed }
}
