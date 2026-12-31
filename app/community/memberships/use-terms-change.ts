"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import type { ChangePlanDto, PlanChangeDto } from "@/lib/service/HsService"
import type { ActionState } from "@/lib/action-state"
import type { PlanChangeState } from "./actions"
import { PLAN_CHANGE_PROBLEMS, planChangeBill } from "./plan-change"

/** Amounts are typed digit by digit; ask once they pause. */
const PAUSE_MS = 300

type Call<T, S = PlanChangeState> = (membershipId: string, terms: T) => Promise<S>

const words = (state: PlanChangeState, fallback: string) => PLAN_CHANGE_PROBLEMS[state.problemType ?? ""] ?? state.error ?? fallback

/** The API's answer to `terms`, worked out without saving; null while they are not complete or not answered. */
export function useChangePreview<T, S extends ActionState>(membershipId: string, terms: T | null, preview: Call<T, S>) {
  const key = JSON.stringify(terms)
  const [answer, setAnswer] = useState<{ key: string; state: S } | null>(null)

  useEffect(() => {
    const asked = JSON.parse(key) as T | null
    if (!asked) return
    let cancelled = false
    const timer = setTimeout(() => {
      preview(membershipId, asked)
        .catch(() => ({ success: false, error: "The change could not be worked out. Try again." }) as S)
        .then((state) => !cancelled && setAnswer({ key, state }))
    }, PAUSE_MS)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [key, membershipId, preview])

  return terms && answer?.key === key ? answer.state : null
}

/**
 * Another plan or price for a membership: what it would do, and the save. `preview` and `save` are
 * server actions, so they never change; `terms` is null until all is chosen.
 */
export function useTermsChange<T extends Pick<ChangePlanDto, "startsFrom">>({
  membershipId,
  terms,
  preview,
  save,
  done,
  failed,
  onClose,
}: {
  membershipId: string
  terms: T | null
  preview: Call<T>
  save: Call<T>
  done: (change: PlanChangeDto) => string
  failed: string
  onClose: () => void
}) {
  const router = useRouter()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const state = useChangePreview(membershipId, terms, preview)
  const change = state?.change

  // Plain state, not a form action: the page behind redraws while this waits, which could lose the answer.
  const submit = async () => {
    if (!terms) return
    setPending(true)
    setError(null)
    try {
      const result = await save(membershipId, terms)
      if (result.success && result.change) {
        toast.success(done(result.change))
        router.refresh()
        onClose()
      } else {
        setError(words(result, failed))
      }
    } catch {
      setError("No answer came back, so this may or may not be saved. Reload the page before you try again.")
    } finally {
      setPending(false)
    }
  }

  return {
    change,
    bill: change ? planChangeBill(change) : null,
    /** Why it cannot be saved yet, once `terms` is complete. */
    blocked: state ? (state.success ? null : words(state, failed)) : "Working out the change…",
    pending,
    error,
    submit,
    close: () => !pending && onClose(),
  }
}
