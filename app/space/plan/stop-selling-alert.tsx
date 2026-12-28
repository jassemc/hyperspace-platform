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
import { archivePlanAction } from "./actions"
import { stopSellingWords } from "./plan-words"

/** Asks before a plan is taken off sale, which cannot be undone. */
export function StopSellingAlert({ plan, onClose }: Readonly<{ plan: PlanDto | null; onClose: () => void }>) {
  const router = useRouter()
  const [pending, setPending] = useState(false)

  const stop = async () => {
    if (!plan) return
    setPending(true)
    try {
      const result = await archivePlanAction(plan.id)
      if (!result.success) {
        toast.error(result.error)
        return
      }
      toast.success(`${plan.name} is no longer sold`)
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
          <AlertDialogTitle>Stop selling {plan?.name}?</AlertDialogTitle>
          <AlertDialogDescription>{stopSellingWords(plan?.activeMemberships ?? 0)}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Keep selling it</AlertDialogCancel>
          <Button variant="destructive" disabled={pending} onClick={stop}>
            {pending ? "Stopping…" : "Stop selling"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
