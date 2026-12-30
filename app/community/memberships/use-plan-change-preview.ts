"use client"

import { useEffect, useState } from "react"
import type { ChangePlanDto } from "@/lib/service/HsService"
import { previewPlanChangeAction, type PlanChangeState } from "./actions"

/** Amounts are typed digit by digit; ask once they pause. */
const PAUSE_MS = 300

/** What the change would cost and leave, worked out by the API. Pass null while a plan is not chosen. */
export function usePlanChangePreview(membershipId: string, terms: ChangePlanDto | null) {
  const key = JSON.stringify(terms)
  const [answer, setAnswer] = useState<{ key: string; state: PlanChangeState } | null>(null)

  useEffect(() => {
    const asked = JSON.parse(key) as ChangePlanDto | null
    if (!asked) return
    let cancelled = false
    const timer = setTimeout(() => {
      previewPlanChangeAction(membershipId, asked)
        .catch((): PlanChangeState => ({ success: false, error: "The change could not be worked out. Try again." }))
        .then((state) => !cancelled && setAnswer({ key, state }))
    }, PAUSE_MS)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [key, membershipId])

  return { state: terms && answer?.key === key ? answer.state : null }
}
