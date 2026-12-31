"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { invoiceTitle } from "@/app/billing/invoices/invoice-actions"
import type { InvoiceDto } from "@/lib/service/HsService"
import { refundTicketAction } from "./actions"
import { DocumentDialog } from "./document-dialog"
import { REFUND_TICKET_PROBLEMS } from "./ticket-problems"
import { refundWords, soldLinks } from "./ticket-values"

export function RefundTicketDialog({ ticket, onClose }: Readonly<{ ticket: InvoiceDto; onClose: () => void }>) {
  const router = useRouter()
  const label = invoiceTitle(ticket)
  const sold = soldLinks(ticket.charges)

  return (
    <DocumentDialog
      id={ticket.id}
      title={`Refund ${label}?`}
      description={refundWords(ticket)}
      save="Refund this receipt"
      payLabel="Given back by"
      action={refundTicketAction}
      problems={REFUND_TICKET_PROBLEMS}
      fallback="The receipt could not be refunded."
      unsureText={`Could not confirm the refund of ${label}. Look for a refund receipt of this customer before you try again.`}
      onDone={({ id, number }) =>
        toast.success(number ? `${label} refunded with ${number}` : `${label} refunded`, {
          duration: 15_000,
          action: { label: "Open the refund receipt", onClick: () => router.push(`/billing/invoices/${id}`) },
        })
      }
      onClose={onClose}
    >
      {sold.length > 0 && (
        <div>
          <p className="text-sm text-muted-foreground">On this receipt</p>
          <ul>
            {sold.map(({ href, label }) => (
              <li key={href}>
                <Link href={href} prefetch={false} className="font-semibold underline underline-offset-4">{label}</Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </DocumentDialog>
  )
}
