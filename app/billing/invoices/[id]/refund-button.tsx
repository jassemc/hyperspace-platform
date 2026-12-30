"use client"

import { useState } from "react"
import { Undo2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { RecordRefundDialog, type CreditNoteToRefund } from "../record-refund-dialog"

/** On a credit note that still has money to give back. */
export function RefundButton({ creditNote }: Readonly<{ creditNote: CreditNoteToRefund }>) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        <Undo2 className="mr-2 h-4 w-4" />
        Record refund
      </Button>
      {open && <RecordRefundDialog creditNote={creditNote} onClose={() => setOpen(false)} />}
    </>
  )
}
