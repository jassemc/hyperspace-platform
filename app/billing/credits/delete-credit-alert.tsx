"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { toast } from "sonner"
import { useRouter } from "next/navigation"
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
} from "@/components/ui/alert-dialog"
import { deleteCreditAction } from "./actions"

interface DeleteCreditAlertProps {
  creditId: string
  creditLabel: string
}

/** Asks first: a deleted credit cannot be brought back. */
export function DeleteCreditAlert({
  creditId,
  creditLabel,
  open,
  onOpenChange,
}: Readonly<DeleteCreditAlertProps & { open: boolean; onOpenChange: (open: boolean) => void }>) {
  const router = useRouter()
  const [pending, setPending] = useState(false)

  const onDelete = async () => {
    setPending(true)
    try {
      const formData = new FormData()
      formData.set("id", creditId)
      const result = await deleteCreditAction({}, formData)
      if (result.success) {
        toast.success("Credit deleted")
        onOpenChange(false)
        router.refresh()
      } else {
        toast.error(result.error ?? "Failed to delete credit")
      }
    } finally {
      setPending(false)
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this credit?</AlertDialogTitle>
          <AlertDialogDescription>
            {creditLabel} will be removed and the balance recalculated. This cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Keep it</AlertDialogCancel>
          <Button variant="destructive" disabled={pending} onClick={onDelete}>
            {pending ? "Deleting..." : "Delete credit"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
