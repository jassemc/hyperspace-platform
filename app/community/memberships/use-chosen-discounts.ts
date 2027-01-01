"use client"

import { useState } from "react"
import { type ChosenDiscount, discountsMessage, discountsProblem, givenDiscounts, type KeptDiscount } from "@/components/form/chosen-discounts"
import type { DiscountDto, PlanDto } from "@/lib/service/HsService"
import { usePlanDiscounts } from "./use-plan-discounts"

/** The discounts given with a plan. `field` goes to a `DiscountsField`. */
export function useChosenDiscounts({
  plan,
  planState = plan ? "chosen" : "none",
  firstDay,
  beside = [],
  taken = [],
  start,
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
}) {
  const { forPlan, loading, failed } = usePlanDiscounts()
  const [chosen, setChosen] = useState<ChosenDiscount[] | null>(null)
  const once = plan?.kind === "one_off"
  const offered = plan ? forPlan(plan.id, once).filter(({ id }) => !taken.includes(id)) : []
  // A discount belongs to a plan: one the plan does not have never counts.
  const value = (chosen ?? start?.(offered) ?? []).filter(({ discountId }) => offered.some(({ id }) => id === discountId))
  const problem = discountsProblem(offered, value, { beside, firstDay })
  const message = discountsMessage({
    plan: planState,
    loading,
    failed,
    offered: offered.length,
    taken: taken.length,
    chosen: value.length,
    problem,
  })
  const wrong = failed || planState === "failed" || problem !== null

  return {
    offered,
    given: givenDiscounts(value),
    /** What must be put right before saving. */
    problem,
    loading,
    failed,
    field: { offered, value, onChange: setChosen, message, wrong, firstDay, once },
  }
}
