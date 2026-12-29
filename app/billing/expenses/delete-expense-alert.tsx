"use client"

import { useState } from "react"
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
import { formatCalendarDate, formatSum } from "@/lib/format"
import type { ExpenseDto } from "@/lib/service/HsService"
import { deleteExpenseAction } from "./actions"

const FAILED = "Could not delete the expense. Try again."

export function DeleteExpenseAlert({
  expense: { id, description, amount, spentOn },
  open,
  onOpenChange,
  onDeleted,
}: Readonly<{ expense: ExpenseDto; open: boolean; onOpenChange: (open: boolean) => void; onDeleted: () => void }>) {
  const [pending, setPending] = useState(false)

  const onDelete = async () => {
    setPending(true)
    try {
      const { success, error } = await deleteExpenseAction(id)
      if (success) {
        toast.success("Expense deleted")
        onDeleted()
      } else {
        toast.error(error ?? FAILED)
      }
    } catch {
      toast.error(FAILED)
    } finally {
      setPending(false)
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this expense?</AlertDialogTitle>
          <AlertDialogDescription className="wrap-anywhere">
            {description}, {formatSum(amount)}, {formatCalendarDate(spentOn)}. It also leaves the totals.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Keep it</AlertDialogCancel>
          <Button variant="destructive" disabled={pending} onClick={onDelete}>
            {pending ? "Deleting…" : "Delete expense"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
