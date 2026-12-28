"use client"

import { useTransition } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { longDate } from "@/components/record/account"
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
import type { AssignmentDto } from "@/lib/service/HsService"
import { removeAssignmentAction } from "./actions"
import { ASSIGNMENT_PROBLEMS } from "./assignment-problems"

/** Asks first: unlike a room given back, nothing of it stays in the history. */
export function RemoveAssignmentAlert({
  assignment,
  resourceName,
  today,
  open,
  onChanged,
  onClose,
}: Readonly<{
  assignment: Pick<AssignmentDto, "id" | "startsAt">
  resourceName: string
  today: string
  open: boolean
  onChanged?: () => void
  onClose: () => void
}>) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()

  const onRemove = () =>
    startTransition(async () => {
      try {
        const { success, error, problemType } = await removeAssignmentAction(assignment.id)
        if (!success) {
          const known = ASSIGNMENT_PROBLEMS[problemType as keyof typeof ASSIGNMENT_PROBLEMS]
          toast.error(known ?? error ?? "This could not be removed.")
          return
        }
        toast.success(`${resourceName} removed`)
        onClose()
        onChanged?.()
        router.refresh()
      } catch (error) {
        console.error("The room could not be removed", error)
        toast.error("No answer came back, so this may or may not be removed. Reload the page to see.")
      }
    })

  return (
    <AlertDialog open={open} onOpenChange={(next) => !next && !pending && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Remove {resourceName}?</AlertDialogTitle>
          <AlertDialogDescription>
            {assignment.startsAt.slice(0, 10) === today
              ? "They have had it since today. It is free again at once, and its history will not show them."
              : `They would have it from ${longDate(assignment.startsAt, today)}. Others can have it for those days again.`}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Keep it</AlertDialogCancel>
          <Button variant="destructive" disabled={pending} onClick={onRemove}>
            {pending ? "Removing..." : "Remove"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
