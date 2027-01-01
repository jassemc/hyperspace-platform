"use client"

import { opensAgain } from "@/app/billing/discounts/voucher-meta"
import { Button } from "@/components/ui/button"
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import type { MembershipDiscountDto } from "@/lib/service/HsService"

/** Mount it only while open. */
export function RemoveDiscountAlert({
  discount,
  pending,
  onClose,
  onConfirm,
}: Readonly<{ discount: MembershipDiscountDto; pending: boolean; onClose: () => void; onConfirm: () => void }>) {
  return (
    <AlertDialog open onOpenChange={(open) => !open && !pending && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Remove {discount.code}?</AlertDialogTitle>
          <AlertDialogDescription>
            {discount.kind === "plan"
              ? "It comes off from the next bill on. Bills already made stay."
              : "New room bookings no longer get it. Bookings already made stay."}
            {discount.voucherCode && ` ${opensAgain([discount.voucherCode])}`}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Keep it</AlertDialogCancel>
          <Button variant="destructive" disabled={pending} onClick={onConfirm}>
            {pending ? "Removing…" : "Remove"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
