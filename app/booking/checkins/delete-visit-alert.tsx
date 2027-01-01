"use client"

import { useTransition } from "react"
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
import { deleteVisitAction } from "./actions"
import { VISIT_PROBLEMS } from "./visit-problems"

/** Asks first: nothing of the visit stays. */
export function DeleteVisitAlert({
  id,
  memberName,
  open,
  onClose,
}: Readonly<{ id: string; memberName: string; open: boolean; onClose: () => void }>) {
  const [pending, startTransition] = useTransition()

  const onDelete = () =>
    startTransition(async () => {
      try {
        const { success, error, problemType } = await deleteVisitAction(id)
        if (!success) {
          toast.error(VISIT_PROBLEMS[problemType ?? ""] ?? error ?? "This visit could not be deleted.")
          return
        }
        toast.success(`The visit of ${memberName} is deleted`)
        onClose()
      } catch (error) {
        console.error("The visit could not be deleted", error)
        toast.error("No answer came back, so it may or may not be deleted. Reload the page to see.")
      }
    })

  return (
    <AlertDialog open={open} onOpenChange={(next) => !next && !pending && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this visit of {memberName}?</AlertDialogTitle>
          <AlertDialogDescription>Credits it used are given back.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Keep it</AlertDialogCancel>
          <Button variant="destructive" disabled={pending} onClick={onDelete}>
            {pending ? "Deleting..." : "Delete visit"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
