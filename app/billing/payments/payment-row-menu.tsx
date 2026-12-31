"use client"

import { useState } from "react"
import { Edit, Trash2 } from "lucide-react"
import { RecordMenu } from "@/components/record/record-menu"
import { DropdownMenuItem } from "@/components/ui/dropdown-menu"
import { formatSum } from "@/lib/format"
import type { PaymentListItemDto } from "@/lib/service/HsService"
import { CorrectPaymentDialog } from "./correct-payment-dialog"
import { RemovePaymentAlert } from "./remove-payment-alert"

/** For a payment or a refund typed wrongly. Money recorded with a receipt has none. */
export function PaymentRowMenu({ payment, timeZone }: Readonly<{ payment: PaymentListItemDto; timeZone: string }>) {
  const [open, setOpen] = useState<"correct" | "remove" | null>(null)
  const label = `the ${payment.kind} of ${formatSum(payment.amount)} on ${payment.invoice.number}`

  return (
    <>
      <RecordMenu label={label}>
        <DropdownMenuItem onSelect={() => setOpen("correct")}>
          <Edit />
          Correct
        </DropdownMenuItem>
        <DropdownMenuItem variant="destructive" onSelect={() => setOpen("remove")}>
          <Trash2 />
          Remove
        </DropdownMenuItem>
      </RecordMenu>
      {open === "correct" && <CorrectPaymentDialog payment={payment} timeZone={timeZone} onClose={() => setOpen(null)} />}
      <RemovePaymentAlert payment={payment} open={open === "remove"} onOpenChange={(next) => setOpen(next ? "remove" : null)} />
    </>
  )
}
