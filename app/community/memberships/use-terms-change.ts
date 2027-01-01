"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import type { ChangePlanDto, PlanChangeDto } from "@/lib/service/HsService"
import type { ActionState } from "@/lib/action-state"
import type { PlanChangeState } from "./actions"
import { CHANGE_MAY_BE_SAVED, keepDoubt, NO_ANSWER } from "./membership-problems"
import { PLAN_CHANGE_PROBLEMS, planChangeBill } from "./plan-change"

/** Amounts are typed digit by digit; ask once they pause. */
const PAUSE_MS = 300

type Call<T, S = PlanChangeState> = (membershipId: string, terms: T) => Promise<S>

const words = (state: PlanChangeState, fallback: string) => PLAN_CHANGE_PROBLEMS[state.problemType ?? ""] ?? state.error ?? fallback

/** It broke down or could not be reached. A refusal stays the same however often it is asked. */
export const canAskAgain = ({ success, status }: ActionState): boolean => !success && (status === undefined || status >= 500)

/**
 * The API's answer to `terms`, worked out without saving: `state` is null while they are not complete or not
 * answered, `askAgain` is there when asking the same once more can help.
 */
export function useChangePreview<T, S extends ActionState>(membershipId: string, terms: T | null, preview: Call<T, S>) {
  const key = JSON.stringify(terms)
  const [answer, setAnswer] = useState<{ key: string; state: S } | null>(null)
  const [attempt, setAttempt] = useState(0)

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
  }, [key, membershipId, preview, attempt])

  const state = terms && answer?.key === key ? answer.state : null
  const askAgain = () => {
    setAnswer(null)
    setAttempt((count) => count + 1)
  }
  return { state, askAgain: state && canAskAgain(state) ? askAgain : undefined }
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
  // A try without a clear answer may have saved it.
  const [unsure, setUnsure] = useState(false)
  const { state, askAgain } = useChangePreview(membershipId, terms, preview)
  const change = state?.change

  // Plain state, not a form action: the page behind redraws while this waits, which could lose the answer.
  const submit = async () => {
    if (!terms) return
    setPending(true)
    setError(null)
    try {
      const result = keepDoubt(await save(membershipId, terms), unsure, CHANGE_MAY_BE_SAVED)
      setUnsure(Boolean(result.unsure))
      if (result.success && result.change) {
        toast.success(done(result.change))
        router.refresh()
        onClose()
      } else {
        setError(words(result, failed))
      }
    } catch {
      setUnsure(true)
      setError(NO_ANSWER)
    } finally {
      setPending(false)
    }
  }

  return {
    change,
    bill: change ? planChangeBill(change) : null,
    /** Why it cannot be saved yet, once `terms` is complete. */
    blocked: state ? (state.success ? null : words(keepDoubt(state, unsure, CHANGE_MAY_BE_SAVED), failed)) : "Working out the change…",
    askAgain,
    pending,
    error,
    submit,
    close: () => !pending && onClose(),
  }
}
