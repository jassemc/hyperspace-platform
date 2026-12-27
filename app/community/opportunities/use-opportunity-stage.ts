import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import type { OpportunityStage } from "@/lib/service/HsService"
import { updateOpportunityAction } from "./actions"
import { OPPORTUNITY_STAGE_LABELS } from "./opportunity-meta"

/** Moves an opportunity to another stage. It can be moved back, so nothing is asked first. */
export function useOpportunityStage({ id, name }: Readonly<{ id: string; name: string }>) {
  const router = useRouter()
  const [pending, setPending] = useState(false)

  const moveTo = async (stage: OpportunityStage): Promise<boolean> => {
    setPending(true)
    try {
      const formData = new FormData()
      formData.set("id", id)
      formData.set("stage", stage)
      const result = await updateOpportunityAction({}, formData)
      if (!result.success) {
        toast.error(result.error ?? "The stage could not be saved. Try again.")
        return false
      }
      toast.success(`${name} marked as ${OPPORTUNITY_STAGE_LABELS[stage].toLowerCase()}`)
      router.refresh()
      return true
    } catch {
      toast.error("The stage could not be saved. Try again.")
      return false
    } finally {
      setPending(false)
    }
  }

  return { pending, moveTo }
}
