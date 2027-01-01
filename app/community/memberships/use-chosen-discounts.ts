"use client"

import { useState } from "react"
import {
  type ChosenDiscount,
  chosenTerms,
  discountsMessage,
  discountsProblem,
  type FoundCode,
  givenDiscounts,
  type KeptDiscount,
  withFound,
} from "@/components/form/chosen-discounts"
import type { DiscountDto, PlanDto, VoucherDto } from "@/lib/service/HsService"
import { usePlanDiscounts } from "./use-plan-discounts"

/** The discounts given with a plan. `field` goes to a `DiscountsField`. */
export function useChosenDiscounts({
  plan,
  planState = plan ? "chosen" : "none",
  firstDay,
  beside = [],
  taken = [],
  start,
  forRooms = true,
  single = false,
  reusable,
}: {
  plan: Pick<PlanDto, "id" | "kind"> | undefined
  /** For a form that loads the plan itself, so nobody is asked to choose one. */
  planState?: "chosen" | "none" | "loading" | "failed"
  firstDay: string
  /** Those the membership keeps. */
  beside?: KeptDiscount[]
  /** Those that cannot be given a second time. */
  taken?: string[]
  /** What is chosen until staff change it. */
  start?: (offered: DiscountDto[]) => ChosenDiscount[]
  /** Discounts on room bookings can be given too. */
  forRooms?: boolean
  /** The form gives one at a time, so a code takes the place of what is chosen. */
  single?: boolean
  /** Codes of used vouchers that can be used again here. */
  reusable?: string[]
}) {
  const { forPlan, loading, failed } = usePlanDiscounts()
  const [chosen, setChosen] = useState<ChosenDiscount[] | null>(null)
  /** Why the last code was not added. It was about the plan of then. */
  const [refusal, setRefusal] = useState<{ planId: string; refused: string } | null>(null)
  const once = plan?.kind === "one_off"
  const offered = plan ? forPlan(plan.id, once).filter(({ id, kind }) => !taken.includes(id) && (forRooms || kind === "plan")) : []
  // A discount belongs to a plan: one the plan does not have never counts. A voucher stays, and says that it does not fit.
  const value = plan ? (chosen ?? start?.(offered) ?? []).filter((one) => chosenTerms(one, offered)) : []
  const problem = discountsProblem(offered, value, { beside, firstDay, taken, plan })
  const message = discountsMessage({
    plan: planState,
    loading,
    failed,
    offered: offered.length,
    taken: taken.length,
    chosen: value.length,
    problem,
  })
  const addFound = (found: FoundCode) => {
    if (!plan) return false
    const { value: next, refused } = withFound(single ? [] : value, found, { offered, taken, plan })
    setRefusal(refused ? { planId: plan.id, refused } : null)
    if (next) setChosen(next)
    return next !== undefined
  }
  const change = (next: ChosenDiscount[]) => {
    setRefusal(null)
    setChosen(next)
  }
  const code =
    plan && !loading && !failed
      ? {
          onFound: (voucher: VoucherDto) => addFound({ voucher }),
          onDiscount: (discount: DiscountDto) => addFound({ discount }),
          message: refusal?.planId === plan.id ? refusal.refused : null,
          reusable,
        }
      : null
  const wrong = failed || planState === "failed" || problem !== null

  return {
    offered,
    given: givenDiscounts(value),
    /** What must be put right before saving. */
    problem,
    loading,
    failed,
    field: { offered, value, onChange: change, message, wrong, firstDay, once, code },
  }
}
