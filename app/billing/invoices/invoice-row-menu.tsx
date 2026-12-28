"use client"

import { useState } from "react"
import { Ban, Banknote, Download } from "lucide-react"
import { RecordMenu } from "@/components/record/record-menu"
import { DropdownMenuItem } from "@/components/ui/dropdown-menu"
import type { InvoiceDto } from "@/lib/service/HsService"
import { VoidInvoiceAlert } from "./invoice-actions-buttons"
import { leftToPay } from "./left-to-pay"
import { RecordPaymentDialog } from "./record-payment-dialog"

/** A click on the row opens the invoice, so the menu does not offer it. */
export function InvoiceRowMenu({ invoice }: Readonly<{ invoice: InvoiceDto }>) {
  const [open, setOpen] = useState<"pay" | "void" | null>(null)
  const label = invoice.number ?? "this draft invoice"
  const outstanding = leftToPay(invoice)

  return (
    <>
      <RecordMenu label={label}>
        {invoice.status === "sent" && outstanding > 0 && (
          <DropdownMenuItem onSelect={() => setOpen("pay")}>
            <Banknote />
            Record a payment
          </DropdownMenuItem>
        )}
        <DropdownMenuItem asChild>
          <a href={`/api/invoices/${invoice.id}/download`}>
            <Download />
            Download PDF
          </a>
        </DropdownMenuItem>
        {invoice.status !== "void" && invoice.status !== "paid" && (
          <DropdownMenuItem variant="destructive" onSelect={() => setOpen("void")}>
            <Ban />
            Void
          </DropdownMenuItem>
        )}
      </RecordMenu>
      {open === "pay" && (
        <RecordPaymentDialog invoice={{ id: invoice.id, label, outstanding }} onClose={() => setOpen(null)} />
      )}
      <VoidInvoiceAlert
        invoiceId={invoice.id}
        label={label}
        open={open === "void"}
        onOpenChange={(next) => setOpen(next ? "void" : null)}
      />
    </>
  )
}
