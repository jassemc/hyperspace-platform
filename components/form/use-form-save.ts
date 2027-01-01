"use client"

import { startTransition, useActionState, useEffect, useRef } from "react"
import { toast } from "sonner"

interface SaveState {
  success?: boolean
  error?: string
  /** The API's own name for a refusal, e.g. "already_checked_in". */
  problemType?: string
  /** It may be saved although it failed. */
  unsure?: boolean
}

/** No answer came back. It keeps what an earlier try saved, such as a new person, or the next one adds it again. */
export const unanswered = <S extends SaveState>(previous: S): S => ({
  ...previous,
  success: false,
  problemType: undefined,
  error: "No answer came back, so this may or may not be saved. Check the list before you try again.",
  unsure: true,
}) as S

/**
 * Saves a form and says how it went. What was typed stays after a refusal:
 * the action gets the fields directly, not as a form `action`, which React
 * would answer by emptying them.
 */
export function useFormSave<S extends SaveState>({
  action,
  done,
  problems = {},
  fallback,
  onClose,
}: {
  action: (previous: S, data: FormData) => Promise<S>
  /** Said once it is saved. */
  done: string | ((state: S) => string)
  /** What a refusal means here, by the API's name for it. */
  problems?: Record<string, string>
  fallback: string
  onClose: () => void
}) {
  const [state, dispatch, pending] = useActionState(
    // A lost connection rejects, which would take the whole page down with the form.
    async (previous: S, data: FormData): Promise<S> => {
      try {
        const next = await action(previous as S, data)
        // Said here, not in the effect: a save can redraw the row that holds the
        // form, and then the form is gone before it hears of its own answer.
        if (next.success) toast.success(typeof done === "function" ? done(next) : done)
        return next
      } catch (error) {
        console.error("The form could not be sent", error)
        return unanswered(previous as S)
      }
    },
    {} as Awaited<S>
  )

  // Each answer is a new object, and `onClose` can change without one.
  const last = useRef<SaveState>(state)
  useEffect(() => {
    if (state === last.current) return
    last.current = state
    if (state.success) onClose()
  }, [state, onClose])

  const refused = Boolean(state.error) || Boolean(state.problemType)
  const error = refused && !pending ? (state.problemType && problems[state.problemType]) || state.error || fallback : null

  return { save: (data: FormData) => startTransition(() => dispatch(data)), pending, error, state: state as S }
}
