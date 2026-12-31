"use client"

import { useState } from "react"
import { FileText, ReceiptText, Undo2 } from "lucide-react"
import { RefundTicketDialog } from "@/app/billing/tickets/refund-ticket-dialog"
import { SwitchToInvoiceDialog } from "@/app/billing/tickets/switch-to-invoice-dialog"
import { SwitchToTicketDialog } from "@/app/billing/tickets/switch-to-ticket-dialog"
import { Button } from "@/components/ui/button"
import type { InvoiceDto } from "@/lib/service/HsService"
import type { InvoiceAction } from "../invoice-actions"

/** Refund a ticket, or put the sale on the other kind of document. */
export function TicketButtons({ invoice, offered }: Readonly<{ invoice: InvoiceDto; offered: InvoiceAction[] }>) {
  const [open, setOpen] = useState<InvoiceAction | null>(null)
  const close = () => setOpen(null)
  return (
    <>
      {offered.includes("refund-ticket") && (
        <Button variant="outline" onClick={() => setOpen("refund-ticket")}>
          <Undo2 className="mr-2 h-4 w-4" />
          Refund this ticket
        </Button>
      )}
      {offered.includes("to-invoice") && (
        <Button variant="outline" onClick={() => setOpen("to-invoice")}>
          <FileText className="mr-2 h-4 w-4" />
          Switch to invoice
        </Button>
      )}
      {offered.includes("to-ticket") && (
        <Button variant="outline" onClick={() => setOpen("to-ticket")}>
          <ReceiptText className="mr-2 h-4 w-4" />
          Switch to ticket
        </Button>
      )}
      {open === "refund-ticket" && <RefundTicketDialog ticket={invoice} onClose={close} />}
      {open === "to-invoice" && <SwitchToInvoiceDialog ticket={invoice} onClose={close} />}
      {open === "to-ticket" && <SwitchToTicketDialog invoice={invoice} onClose={close} />}
    </>
  )
}
