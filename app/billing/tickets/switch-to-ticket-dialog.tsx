"use client"

import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { formatSum } from "@/lib/format"
import type { InvoiceDto } from "@/lib/service/HsService"
import { invoiceToTicketAction } from "./actions"
import { Amounts, DocumentDialog } from "./document-dialog"
import { TO_TICKET_PROBLEMS } from "./ticket-problems"
import { priceOnTicket } from "./ticket-values"

/** For an unpaid invoice or a draft. */
export function SwitchToTicketDialog({ invoice, onClose }: Readonly<{ invoice: InvoiceDto; onClose: () => void }>) {
  const router = useRouter()
  const label = invoice.number ?? "this draft"

  return (
    <DocumentDialog
      id={invoice.id}
      title={`Switch ${label} to a ticket?`}
      description={
        invoice.number
          ? "The invoice keeps its number and is marked as replaced. A ticket has no timbre and is paid now."
          : "The draft becomes the ticket. A ticket has no timbre and is paid now."
      }
      save="Switch to ticket"
      payLabel="Paid by"
      action={invoiceToTicketAction}
      problems={TO_TICKET_PROBLEMS}
      fallback="The invoice could not be switched to a ticket."
      unsureText={`Could not confirm that ${label} was switched. Look at it before you try again.`}
      onDone={({ id, number }) => {
        const now = number ? `ticket ${number}` : "a ticket"
        toast.success(invoice.number ? `${invoice.number} is now ${now}` : `The draft is now ${now}`)
        router.push(`/billing/invoices/${id}`)
      }}
      onClose={onClose}
    >
      <Amounts rows={[{ label: "To collect now", amount: formatSum(priceOnTicket(invoice)) }]} />
    </DocumentDialog>
  )
}
