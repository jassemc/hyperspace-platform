import { useEffect, useRef } from "react"
import { toast } from "sonner"
import type { ActionState } from "./actions"

/**
 * Reports each action result once. useActionState returns a new object per
 * submit, so a save that succeeds after a refused one is still handled.
 */
export function useActionToast(state: ActionState, successMessage: string, onClose: () => void) {
  const handled = useRef(state)

  useEffect(() => {
    if (handled.current === state) return
    handled.current = state
    if (state.success) {
      toast.success(successMessage)
      onClose()
    } else if (state.error) {
      toast.error(state.error)
    }
  }, [state, successMessage, onClose])
}
