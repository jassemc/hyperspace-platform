"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Ban, Banknote, Download, FileCheck, FileText, ReceiptText, Trash2, Undo2 } from "lucide-react"
import { RefundTicketDialog } from "@/app/billing/tickets/refund-ticket-dialog"
import { SwitchToInvoiceDialog } from "@/app/billing/tickets/switch-to-invoice-dialog"
import { SwitchToTicketDialog } from "@/app/billing/tickets/switch-to-ticket-dialog"
import { RecordMenu } from "@/components/record/record-menu"
import { DropdownMenuItem } from "@/components/ui/dropdown-menu"
import type { StaffRole } from "@/lib/auth/staff-role"
import type { InvoiceDto } from "@/lib/service/HsService"
import { VoidInvoiceAlert } from "./void-invoice-alert"
import { owedBack } from "./credit-note"
import { DiscardDraftAlert, IssueDraftAlert } from "./draft-invoice-alerts"
import { type InvoiceAction, invoiceActions } from "./invoice-actions"
import { leftToPay } from "./left-to-pay"
import { RecordPaymentDialog } from "./record-payment-dialog"
import { RecordRefundDialog } from "./record-refund-dialog"

/** What can be done with an invoice or a ticket. A click on its row opens it, so the menu does not offer that. */
export function InvoiceRowMenu({
  invoice,
  role,
  onPage = false,
}: Readonly<{
  invoice: InvoiceDto
  role: StaffRole | null
  /** At the top of the invoice's own page. */
  onPage?: boolean
}>) {
  const router = useRouter()
  const [open, setOpen] = useState<InvoiceAction | null>(null)
  const label = invoice.number ?? "this draft invoice"
  const outstanding = leftToPay(invoice)
  const offered = invoiceActions(invoice, role)
  const toggle = (action: InvoiceAction) => (next: boolean) => setOpen(next ? action : null)

  return (
    <>
      <RecordMenu label={label} head={onPage}>
        {offered.includes("issue") && (
          <DropdownMenuItem onSelect={() => setOpen("issue")}>
            <FileCheck />
            Issue invoice
          </DropdownMenuItem>
        )}
        {offered.includes("pay") && (
          <DropdownMenuItem onSelect={() => setOpen("pay")}>
            <Banknote />
            Record a payment
          </DropdownMenuItem>
        )}
        {offered.includes("refund") && (
          <DropdownMenuItem onSelect={() => setOpen("refund")}>
            <Undo2 />
            Record refund
          </DropdownMenuItem>
        )}
        {offered.includes("refund-ticket") && (
          <DropdownMenuItem onSelect={() => setOpen("refund-ticket")}>
            <Undo2 />
            Refund this receipt
          </DropdownMenuItem>
        )}
        {offered.includes("to-invoice") && (
          <DropdownMenuItem onSelect={() => setOpen("to-invoice")}>
            <FileText />
            Switch to invoice
          </DropdownMenuItem>
        )}
        {offered.includes("to-ticket") && (
          <DropdownMenuItem onSelect={() => setOpen("to-ticket")}>
            <ReceiptText />
            Switch to receipt
          </DropdownMenuItem>
        )}
        {offered.includes("download") && (
          <DropdownMenuItem asChild>
            <a href={`/api/invoices/${invoice.id}/download`}>
              <Download />
              Download PDF
            </a>
          </DropdownMenuItem>
        )}
        {offered.includes("discard") && (
          <DropdownMenuItem variant="destructive" onSelect={() => setOpen("discard")}>
            <Trash2 />
            Discard draft
          </DropdownMenuItem>
        )}
        {offered.includes("void") && (
          <DropdownMenuItem variant="destructive" onSelect={() => setOpen("void")}>
            <Ban />
            Void
          </DropdownMenuItem>
        )}
      </RecordMenu>
      {open === "pay" && (
        <RecordPaymentDialog invoice={{ id: invoice.id, label, outstanding }} onClose={() => setOpen(null)} />
      )}
      {open === "refund" && (
        <RecordRefundDialog creditNote={{ id: invoice.id, label, owed: owedBack(invoice) }} onClose={() => setOpen(null)} />
      )}
      {open === "refund-ticket" && <RefundTicketDialog ticket={invoice} onClose={() => setOpen(null)} />}
      {open === "to-invoice" && <SwitchToInvoiceDialog ticket={invoice} onClose={() => setOpen(null)} />}
      {open === "to-ticket" && <SwitchToTicketDialog invoice={invoice} onClose={() => setOpen(null)} />}
      <IssueDraftAlert draft={invoice} open={open === "issue"} onOpenChange={toggle("issue")} />
      <DiscardDraftAlert
        draft={invoice}
        open={open === "discard"}
        onOpenChange={toggle("discard")}
        // Its page is gone with it.
        onDone={onPage ? () => router.push("/billing/invoices") : undefined}
      />
      <VoidInvoiceAlert invoiceId={invoice.id} label={label} open={open === "void"} onOpenChange={toggle("void")} />
    </>
  )
}
