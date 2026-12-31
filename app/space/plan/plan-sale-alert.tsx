"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import type { PlanDto } from "@/lib/service/HsService"
import { archivePlanAction, unarchivePlanAction } from "./actions"
import { sellAgainWords, soldAgainWords, stopSellingWords } from "./plan-words"

/** Asks before a plan is taken off sale, or put on sale again when it is no longer sold. */
export function PlanSaleAlert({ plan, onClose }: Readonly<{ plan: PlanDto | null; onClose: () => void }>) {
  const router = useRouter()
  const [pending, setPending] = useState(false)
  const again = plan?.status === "archived"

  const stop = async ({ id, name }: PlanDto) => ({ ...(await archivePlanAction(id)), done: `${name} is no longer sold` })
  const sellAgain = async (stopped: PlanDto) => {
    const result = await unarchivePlanAction(stopped.id)
    return { ...result, done: soldAgainWords(stopped, result.code) }
  }

  const confirm = async () => {
    if (!plan) return
    setPending(true)
    try {
      const result = await (again ? sellAgain(plan) : stop(plan))
      if (!result.success) {
        toast.error(result.error)
        return
      }
      toast.success(result.done)
      onClose()
      router.refresh()
    } catch {
      toast.error("No answer came back. Check the list before you try again.")
    } finally {
      setPending(false)
    }
  }

  return (
    <AlertDialog open={plan !== null} onOpenChange={(open) => !open && !pending && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{again ? `Sell ${plan.name} again?` : `Stop selling ${plan?.name}?`}</AlertDialogTitle>
          <AlertDialogDescription>
            {plan && (again ? sellAgainWords(plan) : stopSellingWords(plan.activeMemberships))}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>{again ? "Leave it" : "Keep selling it"}</AlertDialogCancel>
          <Button variant={again ? "default" : "destructive"} disabled={pending} onClick={confirm}>
            {pending ? "Saving…" : again ? "Sell again" : "Stop selling"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
