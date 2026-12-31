"use client"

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
import { Notice } from "@/components/form/notice"
import { businessToday } from "@/lib/format"
import type { MembershipDto } from "@/lib/service/HsService"
import { renewWords } from "./membership-dates"

/** Renewing only appends a cycle, so it is a plain confirmation, not a destructive one. */
export function RenewMembershipAlert({
  open,
  onOpenChange,
  membership,
  pending,
  onConfirm,
}: Readonly<{
  open: boolean
  onOpenChange: (open: boolean) => void
  membership: MembershipDto
  pending: boolean
  onConfirm: () => void
}>) {
  const { adds, ahead } = renewWords(membership, businessToday())
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Renew {membership.name || "this membership"}?</AlertDialogTitle>
          <AlertDialogDescription>{adds}</AlertDialogDescription>
        </AlertDialogHeader>
        {ahead && <Notice>{ahead}</Notice>}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
          <Button disabled={pending} onClick={onConfirm}>
            {pending ? "Renewing..." : "Renew"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
